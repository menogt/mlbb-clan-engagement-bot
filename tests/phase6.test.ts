import { MessageType, SafetyStatus } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../src/database/prisma";
import { aiService } from "../src/modules/ai/ai.service";
import { commandsService } from "../src/modules/commands/commands.service";
import type { IncomingMessagePayload } from "../src/modules/commands/commands.types";
import { groupsService } from "../src/modules/groups/groups.service";
import { membersService } from "../src/modules/members/members.service";
import { MESSAGE_SAFETY_FALLBACK, validateMessage } from "../src/safety/messageSafety";

const cleanDatabase = async () => {
  await prisma.commandLog.deleteMany();
  await prisma.generatedMessageLog.deleteMany();
  await prisma.activityEvent.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.member.deleteMany();
  await prisma.botSetting.deleteMany();
  await prisma.group.deleteMany();
};

const setupGroupAndMembers = async () => {
  const group = await groupsService.createGroup({
    platform: "testConsole",
    platformGroupId: "phase-6-group",
    name: "MLBB Clan",
  });
  const meno = await membersService.registerMember({
    groupId: group.id,
    platformMemberId: "user-1",
    displayName: "Meno",
  });
  const kasun = await membersService.registerMember({
    groupId: group.id,
    platformMemberId: "user-2",
    displayName: "Kasun",
  });

  return {
    group,
    meno,
    kasun,
  };
};

const createIncomingMessage = (text: string): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: "phase-6-group",
  senderId: "user-1",
  senderName: "Meno",
  text,
  timestamp: new Date("2026-06-09T12:00:00.000Z"),
});

beforeEach(async () => {
  await cleanDatabase();
});

describe("Phase 6 AI message generator and safety filter", () => {
  it("generates revival messages", async () => {
    const { group } = await setupGroupAndMembers();

    const generated = await aiService.generateRevivalMessage({
      groupId: group.id,
      inactivityLevel: "medium_inactive",
      roastLevel: 2,
    });

    expect(generated.message).toContain("jungler");
    expect(generated.safetyStatus).toBe("allowed");
  });

  it("generates reminder messages", async () => {
    const { group, kasun } = await setupGroupAndMembers();

    const generated = await aiService.generateReminderMessage({
      groupId: group.id,
      reminderTitle: "Send rank screenshot",
      roastLevel: 3,
      targetMember: {
        id: kasun.id,
        displayName: kasun.displayName,
      },
    });

    expect(generated.message).toContain("Send rank screenshot");
    expect(generated.message).toContain("Kasun");
  });

  it("generates roast messages by roast level", async () => {
    const { group, kasun } = await setupGroupAndMembers();

    const soft = await aiService.generateRoastMessage({
      groupId: group.id,
      roastLevel: 1,
      targetMember: {
        id: kasun.id,
        displayName: kasun.displayName,
      },
    });
    const spicy = await aiService.generateRoastMessage({
      groupId: group.id,
      roastLevel: 3,
      targetMember: {
        id: kasun.id,
        displayName: kasun.displayName,
      },
    });

    expect(soft.message).toContain("Kasun");
    expect(spicy.message).toContain("jungle creeps");
  });

  it("generates mission and fake news messages", async () => {
    const { group } = await setupGroupAndMembers();

    const mission = await aiService.generateMissionMessage({
      groupId: group.id,
    });
    const fakeNews = await aiService.generateFakeNewsMessage({
      groupId: group.id,
    });

    expect(mission.message).toContain("Today's clan mission");
    expect(fakeNews.message).toContain("BREAKING");
  });

  it("allows gameplay roasts and blocks banned topics", () => {
    const allowed = validateMessage("you are bad at retri");
    const blocked = validateMessage("insult about someone's family");

    expect(allowed.safe).toBe(true);
    expect(allowed.reason).toBe("gameplay-related roast");
    expect(blocked.safe).toBe(false);
    expect(blocked.reason).toBe("family insults are not allowed");
  });

  it("uses fallback message when blocked", async () => {
    const { group } = await setupGroupAndMembers();

    const generated = await aiService.generateMessage({
      groupId: group.id,
      category: "generic",
      context: "bad family insult",
    });

    const logs = await prisma.generatedMessageLog.findMany({
      where: {
        groupId: group.id,
        messageType: MessageType.GENERIC,
      },
    });

    expect(generated.message).toBe(MESSAGE_SAFETY_FALLBACK);
    expect(generated.fallbackUsed).toBe(true);
    expect(logs[0].safetyStatus).toBe(SafetyStatus.FALLBACK_USED);
  });

  it("handles /roast, /mission, /fakenews, and /hype commands", async () => {
    const { group, meno } = await setupGroupAndMembers();

    const roast = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/roast @Kasun"),
      group,
      member: meno,
    });
    const mission = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/mission"),
      group,
      member: meno,
    });
    const fakeNews = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/fakenews"),
      group,
      member: meno,
    });
    const hype = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/hype"),
      group,
      member: meno,
    });

    expect(roast.messages[0].text).toContain("Kasun");
    expect(mission.messages[0].text).toContain("Today's clan mission");
    expect(fakeNews.messages[0].text).toContain("BREAKING");
    expect(hype.messages[0].text).toContain("Squad check");
  });

  it("handles /safetytest command", async () => {
    const { group, meno } = await setupGroupAndMembers();

    const allowed = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/safetytest you are bad at retri"),
      group,
      member: meno,
    });
    const blocked = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/safetytest insult about someone's family"),
      group,
      member: meno,
    });

    expect(allowed.messages[0].text).toBe("Allowed: gameplay-related roast.");
    expect(blocked.messages[0].text).toBe("Blocked: family insults are not allowed.");
  });

  it("logs generated messages", async () => {
    const { group, kasun } = await setupGroupAndMembers();

    await aiService.generateRoastMessage({
      groupId: group.id,
      targetMember: {
        id: kasun.id,
        displayName: kasun.displayName,
      },
    });

    const logs = await prisma.generatedMessageLog.findMany({
      where: {
        groupId: group.id,
        messageType: MessageType.ROAST,
      },
    });

    expect(logs).toHaveLength(1);
    expect(logs[0].safetyStatus).toBe(SafetyStatus.APPROVED);
  });
});
