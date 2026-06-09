import { ActivityEventType } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../src/database/prisma";
import { activityService } from "../src/modules/activity/activity.service";
import { commandsService } from "../src/modules/commands/commands.service";
import type { IncomingMessagePayload } from "../src/modules/commands/commands.types";
import { groupsService } from "../src/modules/groups/groups.service";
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

const createTestGroup = async () =>
  groupsService.createGroup({
    platform: "testConsole",
    platformGroupId: "test-whatsapp-group-1",
    name: "MLBB Clan",
  });

const createIncomingMessage = (text: string): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: "test-whatsapp-group-1",
  senderId: "user-1",
  senderName: "Meno",
  text,
  timestamp: new Date("2026-06-09T12:00:00.000Z"),
});

beforeEach(async () => {
  await cleanDatabase();
});

describe("Phase 3 group, member, and activity tracking", () => {
  it("creates a group and updates its purpose", async () => {
    const group = await createTestGroup();

    await groupsService.updateGroupPurpose({
      groupId: group.id,
      purpose: "Keep the clan active with MLBB matches.",
    });

    await expect(groupsService.getGroupPurpose(group.id)).resolves.toBe(
      "Keep the clan active with MLBB matches.",
    );
  });

  it("registers members and tracks message activity", async () => {
    const group = await createTestGroup();
    const member = await membersService.registerMember({
      groupId: group.id,
      platformMemberId: "user-1",
      displayName: "Meno",
    });

    const activeAt = new Date("2026-06-09T12:00:00.000Z");
    const updatedMember = await membersService.recordMessageActivity({
      groupId: group.id,
      platformMemberId: "user-1",
      activeAt,
    });

    expect(member.displayName).toBe("Meno");
    expect(updatedMember.totalMessages).toBe(1);
    expect(updatedMember.lastActiveAt?.toISOString()).toBe(activeAt.toISOString());
  });

  it("logs activity events and finds the last group activity time", async () => {
    const group = await createTestGroup();
    const member = await membersService.registerMember({
      groupId: group.id,
      platformMemberId: "user-1",
      displayName: "Meno",
    });
    const createdAt = new Date("2026-06-09T12:00:00.000Z");

    await activityService.logActivityEvent({
      groupId: group.id,
      memberId: member.id,
      type: ActivityEventType.MESSAGE_SENT,
      messageText: "hello clan",
      createdAt,
    });

    const recentEvents = await activityService.listRecentActivityEvents({
      groupId: group.id,
    });

    expect(recentEvents).toHaveLength(1);
    expect(recentEvents[0].messageText).toBe("hello clan");
    await expect(activityService.getLastGroupActivityTime(group.id)).resolves.toEqual(createdAt);
  });

  it("detects active and inactive members using the 24 hour default", async () => {
    const group = await createTestGroup();
    await membersService.registerMember({
      groupId: group.id,
      platformMemberId: "active-user",
      displayName: "Active Player",
    });
    await membersService.registerMember({
      groupId: group.id,
      platformMemberId: "inactive-user",
      displayName: "Silent Player",
    });

    await membersService.updateMemberLastActive({
      groupId: group.id,
      platformMemberId: "active-user",
      activeAt: new Date("2026-06-09T12:00:00.000Z"),
    });
    await membersService.updateMemberLastActive({
      groupId: group.id,
      platformMemberId: "inactive-user",
      activeAt: new Date("2026-06-07T11:59:00.000Z"),
    });

    const now = new Date("2026-06-09T12:00:00.000Z");
    const activeMembers = await activityService.getActiveMembers({
      groupId: group.id,
      now,
    });
    const inactiveMembers = await activityService.getInactiveMembers({
      groupId: group.id,
      now,
    });

    expect(activeMembers.map((member) => member.displayName)).toEqual(["Active Player"]);
    expect(inactiveMembers.map((member) => member.displayName)).toEqual(["Silent Player"]);
  });

  it("parses basic commands and returns message payloads", async () => {
    const group = await createTestGroup();
    const member = await membersService.registerMember({
      groupId: group.id,
      platformMemberId: "user-1",
      displayName: "Meno",
    });

    const result = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage(
        "/setpurpose Keep the clan active with MLBB matches, reminders, and funny roasts",
      ),
      group,
      member,
    });

    expect(result.handled).toBe(true);
    expect(result.messages[0].text).toBe(
      "Group purpose updated: Keep the clan active with MLBB matches, reminders, and funny roasts",
    );
  });

  it("returns no command response for normal chat messages", async () => {
    const group = await createTestGroup();
    const member = await membersService.registerMember({
      groupId: group.id,
      platformMemberId: "user-1",
      displayName: "Meno",
    });

    const result = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("who is online tonight?"),
      group,
      member,
    });

    expect(result.handled).toBe(false);
    expect(result.messages).toEqual([]);
  });
});

