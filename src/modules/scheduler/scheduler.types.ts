export type ScheduledJobName = "reminder-check" | "inactivity-check" | "weekly-report";

export type ScheduledJobResult = {
  jobName: ScheduledJobName;
  messagesQueued: number;
};

export type ReminderCheckInput = {
  groupId?: string;
  now?: Date;
  markAsHandled?: boolean;
};
