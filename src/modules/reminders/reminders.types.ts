import type { ReminderStatus, ReminderType } from "@prisma/client";

export type CreateReminderInput = {
  groupId: string;
  title: string;
  description?: string;
  reminderType: ReminderType;
  dueAt: Date;
  createdByMemberId: string;
  assignedMemberId?: string;
};

export type ReminderQueryInput = {
  groupId: string;
  memberId?: string;
  includeCancelled?: boolean;
};

export type UpdateReminderStatusInput = {
  reminderId: string;
  memberId?: string;
};

export type DueReminderQuery = {
  now?: Date;
  groupId?: string;
};

export type DueReminderMessage = {
  reminderId: string;
  groupId: string;
  recipientId?: string;
  text: string;
  messageType: "group_message" | "direct_message";
  dueAt: Date;
  status: ReminderStatus;
};
