import { ActivityEventType } from "@prisma/client";

import { prisma } from "../../database/prisma";
import { activityService } from "../activity/activity.service";
import { aiService } from "../ai/ai.service";
import type {
  GroupInactivityStatus,
  InactivityCheckInput,
  InactivityLevel,
  InactivityThresholds,
  RevivalCooldowns,
  RevivalMessagePayload,
} from "./inactivity.types";

export const DEFAULT_INACTIVITY_THRESHOLDS: InactivityThresholds = {
  softHours: 6,
  mediumHours: 24,
  severeHours: 72,
};

export const DEFAULT_REVIVAL_COOLDOWNS: RevivalCooldowns = {
  softHours: 6,
  mediumHours: 12,
  severeHours: 24,
};

const REVIVAL_MESSAGES: Record<Exclude<InactivityLevel, "active">, string[]> = {
  soft_inactive: [
    "This group is getting quiet. Did everyone start farming jungle in real life?",
    "Small activity check. Who is online for a match?",
  ],
  medium_inactive: [
    "This group is quieter than a jungler after missing retri.",
    "24 hours of silence. Even minions have better participation.",
  ],
  severe_inactive: [
    "Clan revival emergency. This group has been silent longer than our base after a failed Lord fight.",
    "72 hours of silence. Confirm who is online, who uninstalled, and who is still stuck in Epic.",
  ],
};

const getCooldownHours = (level: InactivityLevel, cooldowns = DEFAULT_REVIVAL_COOLDOWNS) => {
  if (level === "soft_inactive") {
    return cooldowns.softHours;
  }

  if (level === "medium_inactive") {
    return cooldowns.mediumHours;
  }

  if (level === "severe_inactive") {
    return cooldowns.severeHours;
  }

  return 0;
};

const getMetadataLevel = (metadata: unknown): InactivityLevel | null => {
  if (!metadata || typeof metadata !== "object" || !("inactivityLevel" in metadata)) {
    return null;
  }

  const level = (metadata as { inactivityLevel?: unknown }).inactivityLevel;

  if (
    level === "active" ||
    level === "soft_inactive" ||
    level === "medium_inactive" ||
    level === "severe_inactive"
  ) {
    return level;
  }

  return null;
};

export const inactivityService = {
  thresholds: DEFAULT_INACTIVITY_THRESHOLDS,
  cooldowns: DEFAULT_REVIVAL_COOLDOWNS,

  async getLastGroupActivityTime(groupId: string) {
    const [lastMessageActivity, lastMemberActivity] = await Promise.all([
      activityService.getLastGroupActivityTime(groupId),
      prisma.member.findFirst({
        where: {
          groupId,
          lastActiveAt: {
            not: null,
          },
        },
        orderBy: {
          lastActiveAt: "desc",
        },
        select: {
          lastActiveAt: true,
        },
      }),
    ]);

    const candidates = [lastMessageActivity, lastMemberActivity?.lastActiveAt].filter(
      (date): date is Date => date instanceof Date,
    );

    if (!candidates.length) {
      return null;
    }

    return candidates.sort((left, right) => right.getTime() - left.getTime())[0];
  },

  async calculateGroupInactiveDuration(groupId: string, now = new Date()) {
    const group = await prisma.group.findUnique({
      where: {
        id: groupId,
      },
      select: {
        createdAt: true,
      },
    });
    const lastActivityAt = await this.getLastGroupActivityTime(groupId);
    const comparisonTime = lastActivityAt ?? group?.createdAt ?? null;

    if (!comparisonTime) {
      return {
        lastActivityAt,
        inactiveDurationHours: null,
      };
    }

    return {
      lastActivityAt,
      inactiveDurationHours: Math.max(0, (now.getTime() - comparisonTime.getTime()) / (60 * 60 * 1000)),
    };
  },

  getInactivityLevel(inactiveDurationHours: number | null): InactivityLevel {
    // TODO: Load threshold values from BotSetting once admin settings are fully implemented.
    if (inactiveDurationHours === null || inactiveDurationHours < this.thresholds.softHours) {
      return "active";
    }

    if (inactiveDurationHours >= this.thresholds.severeHours) {
      return "severe_inactive";
    }

    if (inactiveDurationHours >= this.thresholds.mediumHours) {
      return "medium_inactive";
    }

    return "soft_inactive";
  },

  async checkIfGroupIsInactive(input: InactivityCheckInput): Promise<GroupInactivityStatus> {
    const now = input.now ?? new Date();
    const duration = await this.calculateGroupInactiveDuration(input.groupId, now);
    const inactivityLevel = this.getInactivityLevel(duration.inactiveDurationHours);
    const canSendRevival = input.force || (await this.canSendRevival(input.groupId, inactivityLevel, now));
    const shouldSendRevival = inactivityLevel !== "active" && canSendRevival;
    const message = shouldSendRevival
      ? await this.getRevivalMessage(input.groupId, inactivityLevel, duration.inactiveDurationHours)
      : null;

    if (message && input.markAsSent) {
      await this.logRevivalMessage({
        groupId: input.groupId,
        inactivityLevel,
        inactiveDurationHours: duration.inactiveDurationHours,
        message,
        createdAt: now,
      });
    }

    return {
      groupId: input.groupId,
      lastActivityAt: duration.lastActivityAt,
      inactiveDurationHours: duration.inactiveDurationHours,
      inactivityLevel,
      shouldSendRevival,
      message,
    };
  },

  async getInactiveGroups(now = new Date()) {
    const groups = await prisma.group.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });
    const statuses = await Promise.all(
      groups.map((group) =>
        this.checkIfGroupIsInactive({
          groupId: group.id,
          now,
        }),
      ),
    );

    return statuses.filter((status) => status.inactivityLevel !== "active");
  },

  createRevivalMessagePayload(status: GroupInactivityStatus): RevivalMessagePayload | null {
    if (!status.message || status.inactivityLevel === "active") {
      return null;
    }

    return {
      groupId: status.groupId,
      text: status.message,
      messageType: "group_message",
      metadata: {
        inactivityLevel: status.inactivityLevel,
        inactiveDurationHours: status.inactiveDurationHours,
      },
    };
  },

  async getInactiveGroupRevivalPayloads(input: { now?: Date; markAsSent?: boolean } = {}) {
    const now = input.now ?? new Date();
    const groups = await prisma.group.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });
    const statuses = await Promise.all(
      groups.map((group) =>
        this.checkIfGroupIsInactive({
          groupId: group.id,
          now,
          markAsSent: input.markAsSent,
        }),
      ),
    );

    return statuses
      .map((status) => this.createRevivalMessagePayload(status))
      .filter((payload): payload is RevivalMessagePayload => payload !== null);
  },

  async getRevivalMessage(groupId: string, level: InactivityLevel, inactiveDurationHours?: number | null) {
    if (level === "active") {
      return "The clan is active enough for now. No emergency recall needed.";
    }

    const generated = await aiService.generateRevivalMessage({
      groupId,
      inactivityLevel: level,
      roastLevel: level === "severe_inactive" ? 3 : 2,
      metadata: {
        inactiveDurationHours,
      },
    });

    return generated.message || REVIVAL_MESSAGES[level][0];
  },

  async canSendRevival(groupId: string, level: InactivityLevel, now = new Date()) {
    if (level === "active") {
      return false;
    }

    const cooldownHours = getCooldownHours(level);
    const cooldownStart = new Date(now.getTime() - cooldownHours * 60 * 60 * 1000);
    const recentRevivalEvents = await prisma.activityEvent.findMany({
      where: {
        groupId,
        type: ActivityEventType.BOT_REVIVAL_MESSAGE_SENT,
        createdAt: {
          gte: cooldownStart,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return !recentRevivalEvents.some((event) => getMetadataLevel(event.metadata) === level);
  },

  async logRevivalMessage(input: {
    groupId: string;
    inactivityLevel: InactivityLevel;
    inactiveDurationHours: number | null;
    message: string;
    createdAt?: Date;
  }) {
    return activityService.logActivityEvent({
      groupId: input.groupId,
      type: ActivityEventType.BOT_REVIVAL_MESSAGE_SENT,
      messageText: input.message,
      metadata: {
        inactivityLevel: input.inactivityLevel,
        inactiveDurationHours: input.inactiveDurationHours,
        message: input.message,
      },
      createdAt: input.createdAt,
    });
  },
};
