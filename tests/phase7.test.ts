import { ActivityEventType, ReminderStatus, ReminderType } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../src/database/prisma";
import { activityService } from "../src/modules/activity/activity.service";
import { commandsService } from "../src/modules/commands/commands.service";
import type { IncomingMessagePayload } from "../src/modules/commands/commands.types";
import { groupsService } from "../src/modules/groups/groups.service";
import { membersService } from "../src/modules/members/members.service";
import { reportsService } from "../src/modules/reports/reports.service";
import { validateMessage } from "../src/safety/messageSafety";

const now = new Date("2026-06-09T12:00:00.000Z");
const periodStart = new Date("2026-06-02T12:00:00.000Z");

const cleanDatabase = async () => {
  await prisma.commandLog.deleteMany();
  await prisma.generatedMessageLog.deleteMany();
  await prisma.activityEvent.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.member.deleteMany();
  await prisma.botSetting.deleteMany();
  await prisma.group.deleteMany();
};

const setupReportData = async () => {
  const group = await groupsService.createGroup({
    platform: "testConsole",
    platformGroupId: "phase-7-group",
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
  const nimal = await membersService.registerMember({
    groupId: group.id,
    platformMemberId: "user-3",
    displayName: "Nimal",
  });

  const messageSeeds = [
    ...Array.from({ length: 5 }, () => meno),
    ...Array.from({ length: 3 }, () => kasun),
  ];

  await Promise.all(
    messageSeeds.map((member, index) =>
      activityService.logActivityEvent({
        groupId: group.id,
        memberId: member.id,
        type: ActivityEventType.MESSAGE_SENT,
        messageText: `message ${index}`,
        createdAt: new Date("2026-06-08T12:00:00.000Z"),
      }),
    ),
  );

  await prisma.member.update({
    where: { id: meno.id },
    data: { lastActiveAt: new Date("2026-06-08T12:00:00.000Z") },
  });
  await prisma.member.update({
    where: { id: kasun.id },
    data: { lastActiveAt: new Date("2026-06-08T12:00:00.000Z") },
  });

  await prisma.reminder.createMany({
    data: [
      {
        groupId: group.id,
        title: "Submit squad lineup",
        reminderType: ReminderType.PERSONAL,
        createdByMemberId: meno.id,
        assignedMemberId: kasun.id,
        dueAt: new Date("2026-06-07T12:00:00.000Z"),
        status: ReminderStatus.COMPLETED,
        createdAt: new Date("2026-06-06T12:00:00.000Z"),
        completedAt: new Date("2026-06-07T13:00:00.000Z"),
      },
      {
        groupId: group.id,
        title: "Custom match",
        reminderType: ReminderType.GROUP,
        createdByMemberId: meno.id,
        dueAt: new Date("2026-06-07T21:00:00.000Z"),
        status: ReminderStatus.CANCELLED,
        createdAt: new Date("2026-06-06T12:00:00.000Z"),
        cancelledAt: new Date("2026-06-07T18:00:00.000Z"),
      },
      {
        groupId: group.id,
        title: "Send rank screenshot",
        reminderType: ReminderType.PERSONAL,
        createdByMemberId: meno.id,
        assignedMemberId: nimal.id,
        dueAt: new Date("2026-06-07T19:00:00.000Z"),
        status: ReminderStatus.PENDING,
        createdAt: new Date("2026-06-06T12:00:00.000Z"),
      },
    ],
  });

  return { group, meno, kasun, nimal };
};

const createIncomingMessage = (text: string): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: "phase-7-group",
  senderId: "user-1",
  senderName: "Meno",
  text,
  timestamp: now,
});

beforeEach(async () => {
  await cleanDatabase();
});

describe("Phase 7 reports and weekly awards", () => {
  it("calculates group activity stats", async () => {
    const { group } = await setupReportData();

    const stats = await reportsService.getGroupActivityStats({
      groupId: group.id,
      startDate: periodStart,
      endDate: now,
    });

    expect(stats.totalMessages).toBe(8);
    expect(stats.totalActiveMembers).toBe(2);
    expect(stats.totalInactiveMembers).toBe(1);
  });

  it("calculates member leaderboard", async () => {
    const { group } = await setupReportData();

    const leaderboard = await reportsService.getLeaderboard({
      groupId: group.id,
      startDate: periodStart,
      endDate: now,
    });

    expect(leaderboard[0].displayName).toBe("Meno");
    expect(leaderboard[0].messageCount).toBe(5);
    expect(leaderboard[1].displayName).toBe("Kasun");
  });

  it("detects silent members", async () => {
    const { group } = await setupReportData();

    const silentMembers = await reportsService.getSilentMembers({
      groupId: group.id,
      startDate: periodStart,
      endDate: now,
    });

    expect(silentMembers.map((member) => member.displayName)).toEqual(["Nimal"]);
  });

  it("calculates reminder stats", async () => {
    const { group } = await setupReportData();

    const stats = await reportsService.getReminderStats({
      groupId: group.id,
      startDate: periodStart,
      endDate: now,
    });

    expect(stats.remindersCreated).toBe(3);
    expect(stats.remindersCompleted).toBe(1);
    expect(stats.remindersCancelled).toBe(1);
    expect(stats.remindersOverdue).toBe(1);
  });

  it("generates safe award results", async () => {
    const { group } = await setupReportData();

    const awards = await reportsService.generateAwardResults({
      groupId: group.id,
      startDate: periodStart,
      endDate: now,
    });

    expect(awards.map((award) => award.title)).toContain("Most Active Member");
    expect(awards.map((award) => award.title)).toContain("Silent Ninja");
    expect(awards.every((award) => validateMessage(award.description).safe)).toBe(true);
  });

  it("generates a weekly report message", async () => {
    const { group } = await setupReportData();

    const report = await reportsService.generateWeeklyReport({
      groupId: group.id,
      startDate: periodStart,
      endDate: now,
    });

    expect(report.reportText).toContain("Weekly Clan Report - MLBB Clan");
    expect(report.reportText).toContain("Messages: 8");
    expect(report.reportText).toContain("Awards:");
  });

  it("handles /weeklyreport and /awards commands", async () => {
    const { group, meno } = await setupReportData();

    const weeklyReport = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/weeklyreport"),
      group,
      member: meno,
    });
    const awards = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/awards"),
      group,
      member: meno,
    });

    expect(weeklyReport.messages[0].text).toContain("Weekly Clan Report");
    expect(awards.messages[0].text).toContain("Weekly Awards:");
  });

  it("handles /stats, /leaderboard, and /silent commands", async () => {
    const { group, meno } = await setupReportData();

    const stats = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/stats"),
      group,
      member: meno,
    });
    const leaderboard = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/leaderboard"),
      group,
      member: meno,
    });
    const silent = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/silent"),
      group,
      member: meno,
    });

    expect(stats.messages[0].text).toContain("8 messages");
    expect(leaderboard.messages[0].text).toContain("1. Meno - 5 messages");
    expect(silent.messages[0].text).toContain("Nimal");
  });

  it("logs report command activity events", async () => {
    const { group, meno } = await setupReportData();

    await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/stats"),
      group,
      member: meno,
    });
    await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/leaderboard"),
      group,
      member: meno,
    });
    await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/silent"),
      group,
      member: meno,
    });

    const events = await activityService.listRecentActivityEvents({
      groupId: group.id,
    });

    expect(events.map((event) => event.type)).toContain(ActivityEventType.STATS_REQUESTED);
    expect(events.map((event) => event.type)).toContain(ActivityEventType.LEADERBOARD_REQUESTED);
    expect(events.map((event) => event.type)).toContain(ActivityEventType.SILENT_MEMBERS_REQUESTED);
  });
});
