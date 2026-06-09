import { ActivityEventType, ReminderStatus, ReminderType } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../src/database/prisma";
import { activityService } from "../src/modules/activity/activity.service";
import { commandsService } from "../src/modules/commands/commands.service";
import type { IncomingMessagePayload } from "../src/modules/commands/commands.types";
import { groupsService } from "../src/modules/groups/groups.service";
import { membersService } from "../src/modules/members/members.service";
import { remindersService } from "../src/modules/reminders/reminders.service";
import { schedulerService } from "../src/modules/scheduler/scheduler.service";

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
    platformGroupId: "phase-4-group",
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

const createIncomingMessage = (
  text: string,
  timestamp = new Date("2026-06-09T12:00:00.000Z"),
): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: "phase-4-group",
  senderId: "user-1",
  senderName: "Meno",
  text,
  timestamp,
});

beforeEach(async () => {
  await cleanDatabase();
});

describe("Phase 4 reminder system", () => {
  it("creates a group reminder", async () => {
    const { group, meno } = await setupGroupAndMembers();

    const reminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Custom match",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-10T21:00:00.000Z"),
    });

    expect(reminder.title).toBe("Custom match");
    expect(reminder.status).toBe(ReminderStatus.PENDING);
    expect(reminder.reminderType).toBe(ReminderType.GROUP);
  });

  it("creates a personal reminder", async () => {
    const { group, meno, kasun } = await setupGroupAndMembers();

    const reminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Send rank screenshot",
      reminderType: ReminderType.PERSONAL,
      createdByMemberId: meno.id,
      assignedMemberId: kasun.id,
      dueAt: new Date("2026-06-10T19:00:00.000Z"),
    });

    expect(reminder.assignedMemberId).toBe(kasun.id);
    expect(reminder.assignedMember?.displayName).toBe("Kasun");
  });

  it("lists pending reminders", async () => {
    const { group, meno } = await setupGroupAndMembers();

    await remindersService.createReminder({
      groupId: group.id,
      title: "Custom match",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-10T21:00:00.000Z"),
    });

    const reminders = await remindersService.listPendingRemindersByGroup(group.id);

    expect(reminders).toHaveLength(1);
    expect(reminders[0].title).toBe("Custom match");
  });

  it("completes and cancels reminders", async () => {
    const { group, meno } = await setupGroupAndMembers();
    const firstReminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Custom match",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-10T21:00:00.000Z"),
    });
    const secondReminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Scrim planning",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-11T21:00:00.000Z"),
    });

    const completed = await remindersService.completeReminder({
      reminderId: firstReminder.id,
      memberId: meno.id,
    });
    const cancelled = await remindersService.cancelReminder({
      reminderId: secondReminder.id,
      memberId: meno.id,
    });

    expect(completed.status).toBe(ReminderStatus.COMPLETED);
    expect(completed.completedAt).toBeInstanceOf(Date);
    expect(cancelled.status).toBe(ReminderStatus.CANCELLED);
    expect(cancelled.cancelledAt).toBeInstanceOf(Date);
  });

  it("detects due reminders and marks them handled", async () => {
    const { group, meno } = await setupGroupAndMembers();
    const dueReminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Custom match",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-09T11:00:00.000Z"),
    });
    await remindersService.createReminder({
      groupId: group.id,
      title: "Tomorrow task",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-10T11:00:00.000Z"),
    });

    const messages = await schedulerService.getDueReminderMessages({
      groupId: group.id,
      now: new Date("2026-06-09T12:00:00.000Z"),
      markAsHandled: true,
    });
    const updatedReminder = await remindersService.getReminderById(dueReminder.id);

    expect(messages).toHaveLength(1);
    expect(messages[0].text).toContain("Custom match");
    expect(updatedReminder?.status).toBe(ReminderStatus.SENT);
  });

  it("parses /remind and /tasks commands", async () => {
    const { group, meno } = await setupGroupAndMembers();

    const remindResult = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/remind group Custom match at 2026-06-10 21:00"),
      group,
      member: meno,
    });
    const tasksResult = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/tasks"),
      group,
      member: meno,
    });

    expect(remindResult.messages[0].text).toContain("Reminder created: Custom match");
    expect(tasksResult.messages[0].text).toContain("Pending tasks:");
    expect(tasksResult.messages[0].text).toContain("Custom match");
  });

  it("parses personal /remind command", async () => {
    const { group, meno } = await setupGroupAndMembers();

    const result = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/remind @Kasun Send rank screenshot tomorrow 7pm"),
      group,
      member: meno,
    });
    const reminders = await remindersService.listPendingRemindersByGroup(group.id);

    expect(result.messages[0].text).toContain("Reminder created: Send rank screenshot");
    expect(reminders[0].assignedMember?.displayName).toBe("Kasun");
  });

  it("parses /done and /cancel commands", async () => {
    const { group, meno } = await setupGroupAndMembers();
    const doneReminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Custom match",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-10T21:00:00.000Z"),
    });
    const cancelReminder = await remindersService.createReminder({
      groupId: group.id,
      title: "Scrim planning",
      reminderType: ReminderType.GROUP,
      createdByMemberId: meno.id,
      dueAt: new Date("2026-06-11T21:00:00.000Z"),
    });

    const doneResult = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage(`/done ${doneReminder.id}`),
      group,
      member: meno,
    });
    const cancelResult = await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage(`/cancel ${cancelReminder.id}`),
      group,
      member: meno,
    });

    expect(doneResult.messages[0].text).toBe("Task completed. Rare responsible behavior detected.");
    expect(cancelResult.messages[0].text).toBe("Task cancelled. The clan has escaped responsibility again.");
  });

  it("logs reminder lifecycle activity events through commands", async () => {
    const { group, meno } = await setupGroupAndMembers();

    await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage("/remind group Custom match at 2026-06-10 21:00"),
      group,
      member: meno,
    });
    const reminder = (await remindersService.listPendingRemindersByGroup(group.id))[0];
    await commandsService.handleIncomingMessage({
      incomingMessage: createIncomingMessage(`/done ${reminder.id}`),
      group,
      member: meno,
    });

    const events = await activityService.listRecentActivityEvents({
      groupId: group.id,
    });

    expect(events.map((event) => event.type)).toContain(ActivityEventType.REMINDER_CREATED);
    expect(events.map((event) => event.type)).toContain(ActivityEventType.REMINDER_COMPLETED);
  });
});

