import { ActivityEventType, ReminderStatus } from "@prisma/client";

import { prisma } from "../../database/prisma";
import { validateMessage } from "../../safety/messageSafety";
import { aiService } from "../ai/ai.service";
import type {
  GroupActivityStats,
  MemberActivityStat,
  ReminderStats,
  ReportPeriod,
  WeeklyAward,
  WeeklyReport,
  WeeklyReportRequest,
} from "./reports.types";

const getDefaultPeriod = (request: WeeklyReportRequest): ReportPeriod => {
  const endDate = request.endDate ?? request.now ?? new Date();
  const startDate =
    request.startDate ?? new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);

  return {
    startDate,
    endDate,
  };
};

const inPeriod = (period: ReportPeriod) => ({
  gte: period.startDate,
  lte: period.endDate,
});

const formatPeriod = (period: ReportPeriod) =>
  `${period.startDate.toISOString().slice(0, 10)} to ${period.endDate.toISOString().slice(0, 10)}`;

const safeAward = (award: WeeklyAward): WeeklyAward => {
  const safety = validateMessage(award.description);

  return {
    ...award,
    description: safety.safe
      ? award.description
      : "Award description replaced by safety filter. Gameplay jokes only.",
  };
};

const sortByMessages = (members: MemberActivityStat[]) =>
  [...members].sort((left, right) => {
    if (right.messageCount !== left.messageCount) {
      return right.messageCount - left.messageCount;
    }

    return left.displayName.localeCompare(right.displayName);
  });

export const reportsService = {
  async getMemberActivityStats(request: WeeklyReportRequest): Promise<MemberActivityStat[]> {
    const period = getDefaultPeriod(request);
    const members = await prisma.member.findMany({
      where: {
        groupId: request.groupId,
      },
      orderBy: {
        displayName: "asc",
      },
    });

    return Promise.all(
      members.map(async (member) => {
        const [messageCount, activityEventCount, remindersCompleted, remindersMissed] =
          await Promise.all([
            prisma.activityEvent.count({
              where: {
                groupId: request.groupId,
                memberId: member.id,
                type: ActivityEventType.MESSAGE_SENT,
                createdAt: inPeriod(period),
              },
            }),
            prisma.activityEvent.count({
              where: {
                groupId: request.groupId,
                memberId: member.id,
                createdAt: inPeriod(period),
              },
            }),
            prisma.reminder.count({
              where: {
                groupId: request.groupId,
                assignedMemberId: member.id,
                status: ReminderStatus.COMPLETED,
                completedAt: inPeriod(period),
              },
            }),
            prisma.reminder.count({
              where: {
                groupId: request.groupId,
                assignedMemberId: member.id,
                OR: [
                  {
                    status: ReminderStatus.OVERDUE,
                  },
                  {
                    status: ReminderStatus.PENDING,
                    dueAt: {
                      lt: period.endDate,
                    },
                  },
                ],
              },
            }),
          ]);

        return {
          memberId: member.id,
          displayName: member.displayName,
          messageCount,
          activityEventCount,
          lastActiveAt: member.lastActiveAt,
          remindersCompleted,
          remindersMissed,
        };
      }),
    );
  },

  async getLeaderboard(request: WeeklyReportRequest) {
    return sortByMessages(await this.getMemberActivityStats(request));
  },

  async getSilentMembers(request: WeeklyReportRequest) {
    const members = await this.getMemberActivityStats(request);

    return [...members]
      .filter((member) => member.messageCount === 0)
      .sort((left, right) => left.displayName.localeCompare(right.displayName));
  },

  async getInactiveMemberStats(request: WeeklyReportRequest) {
    return this.getSilentMembers(request);
  },

  async getGroupActivityStats(request: WeeklyReportRequest): Promise<GroupActivityStats> {
    const period = getDefaultPeriod(request);
    const group = await prisma.group.findUniqueOrThrow({
      where: {
        id: request.groupId,
      },
    });
    const memberStats = await this.getMemberActivityStats({
      ...request,
      startDate: period.startDate,
      endDate: period.endDate,
    });
    const totalMessages = memberStats.reduce((sum, member) => sum + member.messageCount, 0);
    const totalActiveMembers = memberStats.filter((member) => member.messageCount > 0).length;

    return {
      groupId: group.id,
      groupName: group.name,
      period,
      totalMessages,
      totalActiveMembers,
      totalInactiveMembers: memberStats.length - totalActiveMembers,
    };
  },

  async getReminderStats(request: WeeklyReportRequest): Promise<ReminderStats> {
    const period = getDefaultPeriod(request);
    const [remindersCreated, remindersCompleted, remindersCancelled, overdueStatusCount, missedPendingCount] =
      await Promise.all([
        prisma.reminder.count({
          where: {
            groupId: request.groupId,
            createdAt: inPeriod(period),
          },
        }),
        prisma.reminder.count({
          where: {
            groupId: request.groupId,
            status: ReminderStatus.COMPLETED,
            completedAt: inPeriod(period),
          },
        }),
        prisma.reminder.count({
          where: {
            groupId: request.groupId,
            status: ReminderStatus.CANCELLED,
            cancelledAt: inPeriod(period),
          },
        }),
        prisma.reminder.count({
          where: {
            groupId: request.groupId,
            status: ReminderStatus.OVERDUE,
          },
        }),
        prisma.reminder.count({
          where: {
            groupId: request.groupId,
            status: ReminderStatus.PENDING,
            dueAt: {
              lt: period.endDate,
            },
          },
        }),
      ]);

    return {
      remindersCreated,
      remindersCompleted,
      remindersCancelled,
      remindersOverdue: overdueStatusCount + missedPendingCount,
    };
  },

  async generateAwardResults(request: WeeklyReportRequest): Promise<WeeklyAward[]> {
    const leaderboard = await this.getLeaderboard(request);
    const silentMembers = await this.getSilentMembers(request);
    const awards: WeeklyAward[] = [];
    const mostActive = leaderboard[0];
    const reminderHero = [...leaderboard].sort(
      (left, right) => right.remindersCompleted - left.remindersCompleted,
    )[0];
    const mostDelayed = [...leaderboard].sort((left, right) => right.remindersMissed - left.remindersMissed)[0];

    if (mostActive) {
      awards.push(
        safeAward({
          title: "Most Active Member",
          memberId: mostActive.memberId,
          memberName: mostActive.displayName,
          description: `${mostActive.displayName} carried the chat with ${mostActive.messageCount} messages.`,
        }),
      );
    }

    if (silentMembers[0]) {
      awards.push(
        safeAward({
          title: "Silent Ninja",
          memberId: silentMembers[0].memberId,
          memberName: silentMembers[0].displayName,
          description: `${silentMembers[0].displayName} mastered stealth mode and sent 0 messages.`,
        }),
      );
    }

    if (reminderHero?.remindersCompleted) {
      awards.push(
        safeAward({
          title: "Reminder Hero",
          memberId: reminderHero.memberId,
          memberName: reminderHero.displayName,
          description: `${reminderHero.displayName} completed ${reminderHero.remindersCompleted} reminders. Rare responsibility detected.`,
        }),
      );
    }

    if (mostDelayed?.remindersMissed) {
      awards.push(
        safeAward({
          title: "Professional Delayer",
          memberId: mostDelayed.memberId,
          memberName: mostDelayed.displayName,
          description: `${mostDelayed.displayName} unlocked Professional Delayer with ${mostDelayed.remindersMissed} missed reminders.`,
        }),
      );
    }

    if (mostActive) {
      const generated = await aiService.generateMessage({
        groupId: request.groupId,
        category: "weekly_award",
        roastLevel: 1,
        targetMember: {
          id: mostActive.memberId,
          displayName: mostActive.displayName,
        },
        context: `${mostActive.displayName} gets Clan Carry for keeping the group active.`,
      });
      awards.push(
        safeAward({
          title: "Clan Carry",
          memberId: mostActive.memberId,
          memberName: mostActive.displayName,
          description: generated.message,
        }),
      );
    }

    return awards;
  },

  async createWeeklyReportMessage(report: Omit<WeeklyReport, "reportText">) {
    const leaderboardLines = report.leaderboard
      .slice(0, 5)
      .map((member, index) => `${index + 1}. ${member.displayName} - ${member.messageCount} messages`)
      .join("\n");
    const awardLines = report.awards
      .map((award) => `- ${award.title}: ${award.memberName ?? "Clan"} - ${award.description}`)
      .join("\n");
    const comment = await aiService.generateMessage({
      groupId: report.groupStats.groupId,
      category: "activity_comment",
      roastLevel: 1,
      context: "weekly report closing comment",
    });

    return [
      `Weekly Clan Report - ${report.groupName}`,
      `Period: ${formatPeriod(report.period)}`,
      "",
      `Messages: ${report.groupStats.totalMessages}`,
      `Active members: ${report.groupStats.totalActiveMembers}`,
      `Inactive members: ${report.groupStats.totalInactiveMembers}`,
      `Reminders created: ${report.reminderStats.remindersCreated}`,
      `Reminders completed: ${report.reminderStats.remindersCompleted}`,
      `Reminders cancelled: ${report.reminderStats.remindersCancelled}`,
      `Reminders overdue/missed: ${report.reminderStats.remindersOverdue}`,
      "",
      `Leaderboard:\n${leaderboardLines || "No activity yet."}`,
      "",
      `Awards:\n${awardLines || "No awards this week. The clan needs more gameplay evidence."}`,
      "",
      comment.message,
    ].join("\n");
  },

  async generateWeeklyReport(request: WeeklyReportRequest): Promise<WeeklyReport> {
    const period = getDefaultPeriod(request);
    const [groupStats, reminderStats, leaderboard, silentMembers, awards] = await Promise.all([
      this.getGroupActivityStats({ ...request, startDate: period.startDate, endDate: period.endDate }),
      this.getReminderStats({ ...request, startDate: period.startDate, endDate: period.endDate }),
      this.getLeaderboard({ ...request, startDate: period.startDate, endDate: period.endDate }),
      this.getSilentMembers({ ...request, startDate: period.startDate, endDate: period.endDate }),
      this.generateAwardResults({ ...request, startDate: period.startDate, endDate: period.endDate }),
    ]);
    const group = await prisma.group.findUniqueOrThrow({
      where: {
        id: request.groupId,
      },
    });
    const reportWithoutText = {
      groupName: group.name,
      period,
      groupStats,
      reminderStats,
      leaderboard,
      silentMembers,
      awards,
    };
    const reportText = await this.createWeeklyReportMessage(reportWithoutText);

    return {
      ...reportWithoutText,
      reportText,
    };
  },
};

