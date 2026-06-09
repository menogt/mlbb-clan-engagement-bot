import { ActivityEventType } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../src/database/prisma";
import { activityService } from "../src/modules/activity/activity.service";
import { commandsService } from "../src/modules/commands/commands.service";
import type { IncomingMessagePayload } from "../src/modules/commands/commands.types";
import { groupsService } from "../src/modules/groups/groups.service";
import { inactivityService } from "../src/modules/inactivity/inactivity.service";
import { membersService } from "../src/modules/members/members.service";

const cleanDatabase = async () => {
  await prisma.commandLog.deleteMany();
  await prisma.generatedMessageLog.deleteMany();
  await prisma.activityEvent.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.member.deleteMany();
  await prisma.botSetting.deleteMany();
  await prisma.group.deleteMany();
};

const setupGroup = async (platformGroupId = "phase-5-group") => {
  const group = await groupsService.createGroup({
    platform: "testConsole",
    platformGroupId,
    name: "MLBB Clan",
  });
  const member = await membersService.registerMember({
    groupId: group.id,
    platformMemberId: `${platformGroupId}-user`,
    displayName: "Meno",
  });

  return {
    group,
    member,
  };
};

const logMessageAt = async (groupId: string, memberId: string, createdAt: Date) => {
  await prisma.member.update({
    where: {
      id: memberId,
    },
    data: {
      lastActiveAt: createdAt,
      totalMessages: {
        increment: 1,
      },
    },
  });
  await activityService.logActivityEvent({
    groupId,
    memberId,
    type: ActivityEventType.MESSAGE_SENT,
    messageText: "test activity",
    createdAt,
  });
};

const createIncomingMessage = (
  text: string,
  timestamp = new Date("2026-06-09T12:00:00.000Z"),
): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: "phase-5-group",
  senderId: "phase-5-group-user",
  senderName: "Meno",
  text,
  timestamp,
});

beforeEach(async () => {
  await cleanDatabase();
});

describe("Phase 5 inactivity detection and revival messages", () => {
  it("detects an active group", async () => {
    const { group, member } = await setupGroup();
    const now = new Date("2026-06-09T12:00:00.000Z");

    await logMessageAt(group.id, member.id, new Date("2026-06-09T09:00:00.000Z"));

    const status = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now,
    });

    expect(status.inactivityLevel).toBe("active");
    expect(status.shouldSendRevival).toBe(false);
  });

  it("detects a soft inactive group", async () => {
    const { group, member } = await setupGroup();

    await logMessageAt(group.id, member.id, new Date("2026-06-09T05:00:00.000Z"));

    const status = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now: new Date("2026-06-09T12:00:00.000Z"),
    });

    expect(status.inactivityLevel).toBe("soft_inactive");
    expect(status.shouldSendRevival).toBe(true);
  });

  it("detects a medium inactive group", async () => {
    const { group, member } = await setupGroup();

    await logMessageAt(group.id, member.id, new Date("2026-06-08T11:00:00.000Z"));

    const status = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now: new Date("2026-06-09T12:00:00.000Z"),
    });

    expect(status.inactivityLevel).toBe("medium_inactive");
    expect(status.message).toContain("jungler");
  });

  it("detects a severe inactive group", async () => {
    const { group, member } = await setupGroup();

    await logMessageAt(group.id, member.id, new Date("2026-06-06T11:00:00.000Z"));

    const status = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now: new Date("2026-06-09T12:00:00.000Z"),
    });

    expect(status.inactivityLevel).toBe("severe_inactive");
    expect(status.message).toContain("Clan revival emergency");
  });

  it("creates a revival message payload", async () => {
    const { group, member } = await setupGroup();

    await logMessageAt(group.id, member.id, new Date("2026-06-08T11:00:00.000Z"));

    const status = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now: new Date("2026-06-09T12:00:00.000Z"),
    });
    const payload = inactivityService.createRevivalMessagePayload(status);

    expect(payload?.messageType).toBe("group_message");
    expect(payload?.metadata.inactivityLevel).toBe("medium_inactive");
  });

  it("prevents repeated revival messages during cooldown", async () => {
    const { group, member } = await setupGroup();
    const now = new Date("2026-06-09T12:00:00.000Z");

    await logMessageAt(group.id, member.id, new Date("2026-06-09T05:00:00.000Z"));

    const firstStatus = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now,
      markAsSent: true,
    });
    const secondStatus = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now: new Date("2026-06-09T13:00:00.000Z"),
    });

    expect(firstStatus.shouldSendRevival).toBe(true);
    expect(secondStatus.shouldSendRevival).toBe(false);
  });

  it("handles /activity command", async () => {
    const { group, member } = await setupGroup();

    await logMessageAt(group.id, member.id, new Date("2026-06-09T04:00:00.000Z"));

    const result = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/activity"),
      group,
      member,
    });

    expect(result.messages[0].text).toContain("Status: soft inactive");
  });

  it("handles /revive command", async () => {
    const { group, member } = await setupGroup();

    await logMessageAt(group.id, member.id, new Date("2026-06-08T11:00:00.000Z"));

    const result = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/revive"),
      group,
      member,
    });
    const events = await activityService.listRecentActivityEvents({
      groupId: group.id,
    });

    expect(result.messages[0].text).toContain("jungler");
    expect(events.map((event) => event.type)).toContain(ActivityEventType.BOT_REVIVAL_MESSAGE_SENT);
  });

  it("returns revival payloads for all inactive groups", async () => {
    const inactive = await setupGroup("inactive-group");
    const active = await setupGroup("active-group");

    await logMessageAt(inactive.group.id, inactive.member.id, new Date("2026-06-08T11:00:00.000Z"));
    await logMessageAt(active.group.id, active.member.id, new Date("2026-06-09T11:30:00.000Z"));

    const payloads = await inactivityService.getInactiveGroupRevivalPayloads({
      now: new Date("2026-06-09T12:00:00.000Z"),
    });

    expect(payloads).toHaveLength(1);
    expect(payloads[0].groupId).toBe(inactive.group.id);
  });
});

