import type { ActivityEventType, Prisma } from "@prisma/client";

export type RecordActivityInput = {
  groupId: string;
  memberId?: string;
  type: ActivityEventType;
  messageText?: string;
  metadata?: Prisma.InputJsonValue;
  createdAt?: Date;
};

export type RecentActivityQuery = {
  groupId: string;
  limit?: number;
};

export type MemberActivitySummary = {
  memberId: string;
  displayName: string;
  totalMessages: number;
  lastActiveAt: Date | null;
  eventCount: number;
};

export type ActiveMemberQuery = {
  groupId: string;
  inactiveAfterHours?: number;
  now?: Date;
};
