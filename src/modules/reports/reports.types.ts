export type ReportPeriod = {
  startDate: Date;
  endDate: Date;
};

export type WeeklyReportRequest = {
  groupId: string;
  startDate?: Date;
  endDate?: Date;
  now?: Date;
};

export type MemberActivityStat = {
  memberId: string;
  displayName: string;
  messageCount: number;
  activityEventCount: number;
  lastActiveAt: Date | null;
  remindersCompleted: number;
  remindersMissed: number;
};

export type GroupActivityStats = {
  groupId: string;
  groupName: string;
  period: ReportPeriod;
  totalMessages: number;
  totalActiveMembers: number;
  totalInactiveMembers: number;
};

export type ReminderStats = {
  remindersCreated: number;
  remindersCompleted: number;
  remindersCancelled: number;
  remindersOverdue: number;
};

export type WeeklyAward = {
  title: string;
  memberId?: string;
  memberName?: string;
  description: string;
};

export type WeeklyReport = {
  groupName: string;
  period: ReportPeriod;
  groupStats: GroupActivityStats;
  reminderStats: ReminderStats;
  leaderboard: MemberActivityStat[];
  silentMembers: MemberActivityStat[];
  awards: WeeklyAward[];
  reportText: string;
};

