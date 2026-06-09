import { ActivityEventType, ReminderType } from "@prisma/client";

import type { CommandContext, CommandResult } from "./commands.types";
import { activityService } from "../activity/activity.service";
import { aiService } from "../ai/ai.service";
import { groupsService } from "../groups/groups.service";
import { inactivityService } from "../inactivity/inactivity.service";
import { membersService } from "../members/members.service";
import { remindersService } from "../reminders/reminders.service";
import { reportsService } from "../reports/reports.service";
import { validateMessage } from "../../safety/messageSafety";

const createReply = (context: CommandContext, text: string) => ({
  platform: context.incomingMessage.platform,
  groupId: context.group.id,
  text,
  messageType: "reply" as const,
});

const formatMemberLine = (displayName: string, totalMessages: number, lastActiveAt: Date | null) => {
  const lastActive = lastActiveAt ? lastActiveAt.toISOString() : "never";

  return `${displayName} - ${totalMessages} messages - last active ${lastActive}`;
};

const formatDateTime = (date: Date) => date.toISOString().slice(0, 16).replace("T", " ");

const formatHoursAgo = (hours: number | null) => {
  if (hours === null) {
    return "unknown";
  }

  if (hours < 1) {
    return "less than 1 hour";
  }

  const roundedHours = Math.floor(hours);

  return `${roundedHours} ${roundedHours === 1 ? "hour" : "hours"}`;
};

const formatInactivityLevel = (level: string) => level.replace(/_/g, " ");

const parseClockTime = (hourText: string, minuteText: string | undefined, meridiem: string | undefined) => {
  let hour = Number(hourText);
  const minute = Number(minuteText ?? "0");

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    return null;
  }

  if (meridiem) {
    const lowerMeridiem = meridiem.toLowerCase();

    if (hour < 1 || hour > 12) {
      return null;
    }

    if (lowerMeridiem === "pm" && hour !== 12) {
      hour += 12;
    }

    if (lowerMeridiem === "am" && hour === 12) {
      hour = 0;
    }
  }

  if (hour < 0 || hour > 23) {
    return null;
  }

  return {
    hour,
    minute,
  };
};

const parseDueDate = (rawDate: string, now: Date): Date | null => {
  const trimmed = rawDate.trim();
  const humanMatch = /^(tonight|tomorrow)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(trimmed);

  if (humanMatch) {
    const clock = parseClockTime(humanMatch[2], humanMatch[3], humanMatch[4]);

    if (!clock) {
      return null;
    }

    const dueAt = new Date(now);
    dueAt.setSeconds(0, 0);

    if (humanMatch[1].toLowerCase() === "tomorrow") {
      dueAt.setDate(dueAt.getDate() + 1);
    }

    dueAt.setHours(clock.hour, clock.minute, 0, 0);
    return dueAt;
  }

  const fallbackMatch = /^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})$/.exec(trimmed);

  if (fallbackMatch) {
    const parsedDate = new Date(
      `${fallbackMatch[1]}T${fallbackMatch[2].padStart(2, "0")}:${fallbackMatch[3]}:00`,
    );

    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  const parsedDate = new Date(trimmed);

  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
};

const splitReminderTextAndDate = (rawText: string) => {
  const atMatch = /^(?<title>.+?)\s+at\s+(?<due>.+)$/i.exec(rawText);

  if (atMatch?.groups) {
    return {
      title: atMatch.groups.title.trim(),
      dueText: atMatch.groups.due.trim(),
    };
  }

  const fallbackMatch =
    /^(?<title>.+?)\s+(?<due>(?:tonight|tomorrow)\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2})$/i.exec(
      rawText,
    );

  if (fallbackMatch?.groups) {
    return {
      title: fallbackMatch.groups.title.trim(),
      dueText: fallbackMatch.groups.due.trim(),
    };
  }

  return null;
};

const formatReminderLine = (
  index: number,
  reminder: {
    id: string;
    title: string;
    dueAt: Date;
    assignedMember?: { displayName: string } | null;
  },
) => {
  const assignedText = reminder.assignedMember ? ` - assigned to ${reminder.assignedMember.displayName}` : "";

  return `${index}. ${reminder.title}${assignedText} - due ${formatDateTime(reminder.dueAt)} - id ${reminder.id}`;
};

const findMentionedMember = async (groupId: string, rawMention: string | undefined) => {
  if (!rawMention?.startsWith("@")) {
    return null;
  }

  const targetName = rawMention.slice(1).toLowerCase();
  const members = await membersService.listMembersByGroup(groupId);

  return members.find((member) => member.displayName.toLowerCase() === targetName) ?? null;
};

const logReportCommand = (groupId: string, memberId: string, type: ActivityEventType, createdAt: Date) =>
  activityService.logActivityEvent({
    groupId,
    memberId,
    type,
    createdAt,
  });

export const commandsService = {
  async handleIncomingMessage(context: CommandContext): Promise<CommandResult> {
    const text = context.incomingMessage.text.trim();

    if (!text.startsWith("/")) {
      return {
        handled: false,
        messages: [],
      };
    }

    const [rawCommand, ...argumentParts] = text.split(/\s+/);
    const command = rawCommand.toLowerCase();
    const argumentText = argumentParts.join(" ").trim();

    if (command === "/setpurpose") {
      if (!argumentText) {
        return {
          handled: true,
          messages: [createReply(context, "Usage: /setpurpose <purpose>")],
        };
      }

      await groupsService.updateGroupPurpose({
        groupId: context.group.id,
        purpose: argumentText,
      });

      return {
        handled: true,
        messages: [createReply(context, `Group purpose updated: ${argumentText}`)],
      };
    }

    if (command === "/purpose") {
      const purpose = await groupsService.getGroupPurpose(context.group.id);

      return {
        handled: true,
        messages: [
          createReply(
            context,
            purpose ? `Group purpose: ${purpose}` : "No group purpose set yet. Use /setpurpose <purpose>.",
          ),
        ],
      };
    }

    if (command === "/register") {
      const displayName = argumentText || context.incomingMessage.senderName;
      const member = await membersService.registerMember({
        groupId: context.group.id,
        platformMemberId: context.member.platformMemberId,
        displayName,
      });

      return {
        handled: true,
        messages: [createReply(context, `Registered member: ${member.displayName}`)],
      };
    }

    if (command === "/members") {
      const members = await membersService.listMembersByGroup(context.group.id);
      const memberText = members.length
        ? members
            .map((member) => formatMemberLine(member.displayName, member.totalMessages, member.lastActiveAt))
            .join("\n")
        : "No members registered yet.";

      return {
        handled: true,
        messages: [createReply(context, `Members:\n${memberText}`)],
      };
    }

    if (command === "/active") {
      const members = await activityService.getActiveMembers({
        groupId: context.group.id,
      });
      const memberText = members.length
        ? members
            .map((member) => formatMemberLine(member.displayName, member.totalMessages, member.lastActiveAt))
            .join("\n")
        : "No active members in the last 24 hours.";

      return {
        handled: true,
        messages: [createReply(context, `Active members:\n${memberText}`)],
      };
    }

    if (command === "/inactive") {
      const members = await activityService.getInactiveMembers({
        groupId: context.group.id,
      });
      const memberText = members.length
        ? members
            .map((member) => formatMemberLine(member.displayName, member.totalMessages, member.lastActiveAt))
            .join("\n")
        : "No inactive members. The clan is awake for now.";

      return {
        handled: true,
        messages: [createReply(context, `Inactive members:\n${memberText}`)],
      };
    }

    if (command === "/activity") {
      const status = await inactivityService.checkIfGroupIsInactive({
        groupId: context.group.id,
        now: context.incomingMessage.timestamp,
      });
      const lastActivityText = status.lastActivityAt
        ? `${formatHoursAgo(status.inactiveDurationHours)} ago`
        : "no tracked messages yet";
      const activityComment =
        status.inactivityLevel === "active"
          ? "The clan is still breathing."
          : "The clan is starting to smell abandoned.";

      return {
        handled: true,
        messages: [
          createReply(
            context,
            `Last group activity: ${lastActivityText}. Status: ${formatInactivityLevel(
              status.inactivityLevel,
            )}. ${activityComment}`,
          ),
        ],
      };
    }

    if (command === "/revive") {
      const status = await inactivityService.checkIfGroupIsInactive({
        groupId: context.group.id,
        now: context.incomingMessage.timestamp,
        force: true,
        markAsSent: true,
      });
      const message =
        status.message ??
        "Emergency revival activated. Who is online before I report this clan as abandoned?";

      return {
        handled: true,
        messages: [createReply(context, message)],
      };
    }

    if (command === "/roast") {
      const targetMember = await findMentionedMember(context.group.id, argumentParts[0]);

      if (!targetMember) {
        return {
          handled: true,
          messages: [createReply(context, "Usage: /roast @member. The target must register first.")],
        };
      }

      const generated = await aiService.generateRoastMessage({
        groupId: context.group.id,
        targetMember: {
          id: targetMember.id,
          displayName: targetMember.displayName,
        },
        roastLevel: 2,
        context: argumentParts.slice(1).join(" "),
      });

      return {
        handled: true,
        messages: [createReply(context, generated.message)],
      };
    }

    if (command === "/mission") {
      const generated = await aiService.generateMissionMessage({
        groupId: context.group.id,
        roastLevel: 1,
        groupPurpose: context.group.purpose,
      });

      return {
        handled: true,
        messages: [createReply(context, generated.message)],
      };
    }

    if (command === "/fakenews") {
      const generated = await aiService.generateFakeNewsMessage({
        groupId: context.group.id,
        roastLevel: 2,
        groupPurpose: context.group.purpose,
      });

      return {
        handled: true,
        messages: [createReply(context, generated.message)],
      };
    }

    if (command === "/hype") {
      const generated = await aiService.generateMessage({
        groupId: context.group.id,
        category: "hype",
        tone: "motivational",
        roastLevel: 1,
        groupPurpose: context.group.purpose,
      });

      return {
        handled: true,
        messages: [createReply(context, generated.message)],
      };
    }

    if (command === "/botstyle") {
      return {
        handled: true,
        messages: [
          createReply(
            context,
            "Bot style: sarcastic MLBB clan assistant. Funny, useful, slightly chaotic, safe, and focused on gameplay roasts only.",
          ),
        ],
      };
    }

    if (command === "/safetytest") {
      if (!argumentText) {
        return {
          handled: true,
          messages: [createReply(context, "Usage: /safetytest <message>")],
        };
      }

      const safety = validateMessage(argumentText);

      return {
        handled: true,
        messages: [
          createReply(
            context,
            safety.safe ? `Allowed: ${safety.reason}.` : `Blocked: ${safety.reason}.`,
          ),
        ],
      };
    }

    if (command === "/weeklyreport") {
      const report = await reportsService.generateWeeklyReport({
        groupId: context.group.id,
        now: context.incomingMessage.timestamp,
      });
      await logReportCommand(
        context.group.id,
        context.member.id,
        ActivityEventType.WEEKLY_REPORT_GENERATED,
        context.incomingMessage.timestamp,
      );

      return {
        handled: true,
        messages: [createReply(context, report.reportText)],
      };
    }

    if (command === "/awards") {
      const awards = await reportsService.generateAwardResults({
        groupId: context.group.id,
        now: context.incomingMessage.timestamp,
      });
      const awardText = awards.length
        ? awards
            .map((award) => `${award.title}: ${award.memberName ?? "Clan"} - ${award.description}`)
            .join("\n")
        : "No awards yet. The clan needs more evidence.";

      await logReportCommand(
        context.group.id,
        context.member.id,
        ActivityEventType.AWARDS_GENERATED,
        context.incomingMessage.timestamp,
      );

      return {
        handled: true,
        messages: [createReply(context, `Weekly Awards:\n${awardText}`)],
      };
    }

    if (command === "/stats") {
      const [stats, reminderStats] = await Promise.all([
        reportsService.getGroupActivityStats({
          groupId: context.group.id,
          now: context.incomingMessage.timestamp,
        }),
        reportsService.getReminderStats({
          groupId: context.group.id,
          now: context.incomingMessage.timestamp,
        }),
      ]);

      await logReportCommand(
        context.group.id,
        context.member.id,
        ActivityEventType.STATS_REQUESTED,
        context.incomingMessage.timestamp,
      );

      return {
        handled: true,
        messages: [
          createReply(
            context,
            `Group stats for the last 7 days: ${stats.totalMessages} messages, ${stats.totalActiveMembers} active members, ${stats.totalInactiveMembers} inactive members, ${reminderStats.remindersCompleted} reminders completed. The clan is breathing, but not confidently.`,
          ),
        ],
      };
    }

    if (command === "/leaderboard") {
      const leaderboard = await reportsService.getLeaderboard({
        groupId: context.group.id,
        now: context.incomingMessage.timestamp,
      });
      const leaderboardText = leaderboard.length
        ? leaderboard
            .slice(0, 10)
            .map((member, index) => `${index + 1}. ${member.displayName} - ${member.messageCount} messages`)
            .join("\n")
        : "No leaderboard yet. Someone needs to type first.";

      await logReportCommand(
        context.group.id,
        context.member.id,
        ActivityEventType.LEADERBOARD_REQUESTED,
        context.incomingMessage.timestamp,
      );

      return {
        handled: true,
        messages: [createReply(context, `Activity leaderboard:\n${leaderboardText}`)],
      };
    }

    if (command === "/silent") {
      const silentMembers = await reportsService.getSilentMembers({
        groupId: context.group.id,
        now: context.incomingMessage.timestamp,
      });
      const silentText = silentMembers.length
        ? silentMembers.map((member) => member.displayName).join(", ")
        : "No silent members. Suspiciously healthy clan activity.";

      await logReportCommand(
        context.group.id,
        context.member.id,
        ActivityEventType.SILENT_MEMBERS_REQUESTED,
        context.incomingMessage.timestamp,
      );

      return {
        handled: true,
        messages: [
          createReply(
            context,
            silentMembers.length
              ? `Silent members: ${silentText}. Last seen somewhere between Epic prison and a missed turtle rotation.`
              : silentText,
          ),
        ],
      };
    }

    if (command === "/remind") {
      const [targetText, ...reminderParts] = argumentParts;
      const reminderText = reminderParts.join(" ").trim();

      if (!targetText || !reminderText) {
        return {
          handled: true,
          messages: [
            createReply(
              context,
              "Usage: /remind group <task> at <date/time> or /remind @member <task> at <date/time>",
            ),
          ],
        };
      }

      const splitReminder = splitReminderTextAndDate(reminderText);

      if (!splitReminder) {
        return {
          handled: true,
          messages: [
            createReply(
              context,
              "I could not find the reminder time. Try: /remind group Custom match at 2026-06-10 21:00",
            ),
          ],
        };
      }

      const dueAt = parseDueDate(splitReminder.dueText, context.incomingMessage.timestamp);

      if (!dueAt) {
        return {
          handled: true,
          messages: [
            createReply(
              context,
              "I could not understand that date. Use ISO, 2026-06-10 21:00, tonight 9pm, or tomorrow 7pm.",
            ),
          ],
        };
      }

      let assignedMemberId: string | undefined;
      let reminderType: ReminderType = ReminderType.GROUP;

      if (targetText.toLowerCase() !== "group") {
        if (!targetText.startsWith("@")) {
          return {
            handled: true,
            messages: [createReply(context, "Reminder target must be group or @member.")],
          };
        }

        const targetName = targetText.slice(1).toLowerCase();
        const members = await membersService.listMembersByGroup(context.group.id);
        const assignedMember = members.find((member) => member.displayName.toLowerCase() === targetName);

        if (!assignedMember) {
          return {
            handled: true,
            messages: [createReply(context, `I could not find @${targetText.slice(1)}. Ask them to /register first.`)],
          };
        }

        assignedMemberId = assignedMember.id;
        reminderType = ReminderType.PERSONAL;
      }

      const reminder = await remindersService.createReminder({
        groupId: context.group.id,
        title: splitReminder.title,
        reminderType,
        assignedMemberId,
        createdByMemberId: context.member.id,
        dueAt,
      });

      await activityService.logActivityEvent({
        groupId: context.group.id,
        memberId: context.member.id,
        type: ActivityEventType.REMINDER_CREATED,
        messageText: splitReminder.title,
        metadata: {
          reminderId: reminder.id,
          reminderType,
          assignedMemberId,
        },
        createdAt: context.incomingMessage.timestamp,
      });

      return {
        handled: true,
        messages: [
          createReply(
            context,
            `Reminder created: ${reminder.title}. Do not disappear like our marksman during team fights.`,
          ),
        ],
      };
    }

    if (command === "/tasks") {
      const reminders = await remindersService.listPendingRemindersByGroup(context.group.id);
      const taskText = reminders.length
        ? reminders.map((reminder, index) => formatReminderLine(index + 1, reminder)).join("\n")
        : "No pending tasks. Suspiciously responsible clan behavior.";

      return {
        handled: true,
        messages: [createReply(context, `Pending tasks:\n${taskText}`)],
      };
    }

    if (command === "/done") {
      if (!argumentText) {
        return {
          handled: true,
          messages: [createReply(context, "Usage: /done <taskId>")],
        };
      }

      const reminder = await remindersService.getReminderById(argumentText);

      if (!reminder || reminder.groupId !== context.group.id) {
        return {
          handled: true,
          messages: [createReply(context, "I could not find that task in this group.")],
        };
      }

      await remindersService.completeReminder({
        reminderId: reminder.id,
        memberId: context.member.id,
      });
      await activityService.logActivityEvent({
        groupId: context.group.id,
        memberId: context.member.id,
        type: ActivityEventType.REMINDER_COMPLETED,
        messageText: reminder.title,
        metadata: {
          reminderId: reminder.id,
        },
        createdAt: context.incomingMessage.timestamp,
      });

      return {
        handled: true,
        messages: [createReply(context, "Task completed. Rare responsible behavior detected.")],
      };
    }

    if (command === "/cancel") {
      if (!argumentText) {
        return {
          handled: true,
          messages: [createReply(context, "Usage: /cancel <taskId>")],
        };
      }

      const reminder = await remindersService.getReminderById(argumentText);

      if (!reminder || reminder.groupId !== context.group.id) {
        return {
          handled: true,
          messages: [createReply(context, "I could not find that task in this group.")],
        };
      }

      await remindersService.cancelReminder({
        reminderId: reminder.id,
        memberId: context.member.id,
      });
      await activityService.logActivityEvent({
        groupId: context.group.id,
        memberId: context.member.id,
        type: ActivityEventType.REMINDER_CANCELLED,
        messageText: reminder.title,
        metadata: {
          reminderId: reminder.id,
        },
        createdAt: context.incomingMessage.timestamp,
      });

      return {
        handled: true,
        messages: [createReply(context, "Task cancelled. The clan has escaped responsibility again.")],
      };
    }

    return {
      handled: true,
      messages: [createReply(context, `Unknown command: ${command}`)],
    };
  },
};
