import { ActivityEventType } from "@prisma/client";

import { activityService } from "../activity/activity.service";
import { remindersService } from "../reminders/reminders.service";
import type { ReminderCheckInput } from "./scheduler.types";

export const schedulerService = {
  async getDueReminderMessages(input: ReminderCheckInput = {}) {
    const messages = await remindersService.getDueReminderMessages({
      groupId: input.groupId,
      now: input.now,
    });

    if (input.markAsHandled) {
      await Promise.all(
        messages.map(async (message) => {
          await remindersService.markDueReminderAsHandled(message.reminderId);
          await activityService.logActivityEvent({
            groupId: message.groupId,
            type: ActivityEventType.REMINDER_DUE,
            messageText: message.text,
            metadata: {
              reminderId: message.reminderId,
              recipientId: message.recipientId,
            },
            createdAt: input.now,
          });
        }),
      );
    }

    return messages;
  },
};
