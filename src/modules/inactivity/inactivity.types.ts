export type InactivityLevel = "active" | "soft_inactive" | "medium_inactive" | "severe_inactive";

export type InactivityThresholds = {
  softHours: number;
  mediumHours: number;
  severeHours: number;
};

export type RevivalCooldowns = {
  softHours: number;
  mediumHours: number;
  severeHours: number;
};

export type InactivityCheckInput = {
  groupId: string;
  now?: Date;
  markAsSent?: boolean;
  force?: boolean;
};

export type GroupInactivityStatus = {
  groupId: string;
  lastActivityAt: Date | null;
  inactiveDurationHours: number | null;
  inactivityLevel: InactivityLevel;
  shouldSendRevival: boolean;
  message: string | null;
};

export type RevivalMessagePayload = {
  groupId: string;
  text: string;
  messageType: "group_message";
  metadata: {
    inactivityLevel: InactivityLevel;
    inactiveDurationHours: number | null;
  };
};

