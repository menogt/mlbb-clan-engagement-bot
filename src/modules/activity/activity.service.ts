import { ActivityEventType } from "@prisma/client";

import { prisma } from "../../database/prisma";
import type {
  ActiveMemberQuery,
  MemberActivitySummary,
  RecentActivityQuery,
  RecordActivityInput,
} from "./activity.types";

const DEFAULT_INACTIVE_AFTER_HOURS = 24;

const getActivityCutoff = (query: ActiveMemberQuery): Date => {
  const now = query.now ?? new Date();
  const inactiveAfterHours = query.inactiveAfterHours ?? DEFAULT_INACTIVE_AFTER_HOURS;

  return new Date(now.getTime() - inactiveAfterHours * 60 * 60 * 1000);
};

export const activityService = {
  inactiveAfterHours: DEFAULT_INACTIVE_AFTER_HOURS,

  async logActivityEvent(input: RecordActivityInput) {
    return prisma.activityEvent.create({
      data: {
        groupId: input.groupId,
        memberId: input.memberId,
        type: input.type,
        messageText: input.messageText,
        metadata: input.metadata,
        createdAt: input.createdAt,
      },
    });
  },

  async listRecentActivityEvents(query: RecentActivityQuery) {
    return prisma.activityEvent.findMany({
      where: {
        groupId: query.groupId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: query.limit ?? 25,
    });
  },

  async getLastGroupActivityTime(groupId: string) {
    const lastActivity = await prisma.activityEvent.findFirst({
      where: {
        groupId,
        type: ActivityEventType.MESSAGE_SENT,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        createdAt: true,
      },
    });

    return lastActivity?.createdAt ?? null;
  },

  async getMemberActivitySummary(groupId: string): Promise<MemberActivitySummary[]> {
    const members = await prisma.member.findMany({
      where: {
        groupId,
      },
      orderBy: {
        displayName: "asc",
      },
      include: {
        _count: {
          select: {
            activityEvents: true,
          },
        },
      },
    });

    return members.map((member) => ({
      memberId: member.id,
      displayName: member.displayName,
      totalMessages: member.totalMessages,
      lastActiveAt: member.lastActiveAt,
      eventCount: member._count.activityEvents,
    }));
  },

  async getActiveMembers(query: ActiveMemberQuery) {
    const cutoff = getActivityCutoff(query);

    return prisma.member.findMany({
      where: {
        groupId: query.groupId,
        lastActiveAt: {
          gte: cutoff,
        },
      },
      orderBy: {
        lastActiveAt: "desc",
      },
    });
  },

  async getInactiveMembers(query: ActiveMemberQuery) {
    const cutoff = getActivityCutoff(query);

    return prisma.member.findMany({
      where: {
        groupId: query.groupId,
        OR: [
          {
            lastActiveAt: null,
          },
          {
            lastActiveAt: {
              lt: cutoff,
            },
          },
        ],
      },
      orderBy: {
        displayName: "asc",
      },
    });
  },
};
