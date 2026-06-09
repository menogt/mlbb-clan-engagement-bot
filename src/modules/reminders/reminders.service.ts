import { ReminderStatus, ReminderType } from "@prisma/client";

import { prisma } from "../../database/prisma";
import { aiService } from "../ai/ai.service";
import type {
  CreateReminderInput,
  DueReminderMessage,
  DueReminderQuery,
  ReminderQueryInput,
  UpdateReminderStatusInput,
} from "./reminders.types";

export const remindersService = {
  async createReminder(input: CreateReminderInput) {
    return prisma.reminder.create({
      data: {
        groupId: input.groupId,
        title: input.title,
        description: input.description,
        reminderType: input.reminderType,
        createdByMemberId: input.createdByMemberId,
        assignedMemberId: input.assignedMemberId,
        dueAt: input.dueAt,
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
    });
  },

  async getReminderById(reminderId: string) {
    return prisma.reminder.findUnique({
      where: {
        id: reminderId,
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
    });
  },

  async listRemindersByGroup(query: ReminderQueryInput) {
    return prisma.reminder.findMany({
      where: {
        groupId: query.groupId,
        ...(query.memberId
          ? {
              OR: [
                {
                  assignedMemberId: query.memberId,
                },
                {
                  createdByMemberId: query.memberId,
                },
              ],
            }
          : {}),
        ...(query.includeCancelled
          ? {}
          : {
              status: {
                not: ReminderStatus.CANCELLED,
              },
            }),
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
      orderBy: {
        dueAt: "asc",
      },
    });
  },

  async listPendingRemindersByGroup(groupId: string) {
    return prisma.reminder.findMany({
      where: {
        groupId,
        status: ReminderStatus.PENDING,
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
      orderBy: {
        dueAt: "asc",
      },
    });
  },

  async completeReminder(input: UpdateReminderStatusInput) {
    return prisma.reminder.update({
      where: {
        id: input.reminderId,
      },
      data: {
        status: ReminderStatus.COMPLETED,
        completedAt: new Date(),
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
    });
  },

  async cancelReminder(input: UpdateReminderStatusInput) {
    return prisma.reminder.update({
      where: {
        id: input.reminderId,
      },
      data: {
        status: ReminderStatus.CANCELLED,
        cancelledAt: new Date(),
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
    });
  },

  async markReminderOverdue(reminderId: string) {
    return prisma.reminder.update({
      where: {
        id: reminderId,
      },
      data: {
        status: ReminderStatus.OVERDUE,
      },
    });
  },

  async getDueReminders(query: DueReminderQuery = {}) {
    return prisma.reminder.findMany({
      where: {
        status: ReminderStatus.PENDING,
        dueAt: {
          lte: query.now ?? new Date(),
        },
        ...(query.groupId
          ? {
              groupId: query.groupId,
            }
          : {}),
      },
      include: {
        assignedMember: true,
        createdBy: true,
      },
      orderBy: {
        dueAt: "asc",
      },
    });
  },

  async markReminderAsSent(reminderId: string) {
    return prisma.reminder.update({
      where: {
        id: reminderId,
      },
      data: {
        status: ReminderStatus.SENT,
        sentAt: new Date(),
      },
    });
  },

  async getDueReminderMessages(query: DueReminderQuery = {}): Promise<DueReminderMessage[]> {
    const dueReminders = await this.getDueReminders(query);

    return Promise.all(
      dueReminders.map(async (reminder) => {
        const generated = await aiService.generateReminderMessage({
          groupId: reminder.groupId,
          reminderTitle: reminder.title,
          roastLevel: reminder.assignedMember ? 1 : 2,
          targetMember: reminder.assignedMember
            ? {
                id: reminder.assignedMember.id,
                displayName: reminder.assignedMember.displayName,
              }
            : undefined,
        });

        return {
          reminderId: reminder.id,
          groupId: reminder.groupId,
          recipientId:
            reminder.reminderType === ReminderType.PERSONAL ? reminder.assignedMemberId ?? undefined : undefined,
          text: generated.message,
          messageType: reminder.reminderType === ReminderType.PERSONAL ? "direct_message" : "group_message",
          dueAt: reminder.dueAt,
          status: reminder.status,
        };
      }),
    );
  },

  async markDueReminderAsHandled(reminderId: string) {
    return this.markReminderAsSent(reminderId);
  },
};
