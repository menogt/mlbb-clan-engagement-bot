export type SupportedPlatform = "testConsole" | "whatsapp" | "discord" | "telegram";

export type IncomingMessagePayload = {
  platform: SupportedPlatform;
  groupId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Date;
  raw?: unknown;
};

export type OutgoingMessagePayload = {
  platform: SupportedPlatform;
  groupId: string;
  recipientId?: string;
  text: string;
  messageType: "reply" | "group_message" | "direct_message";
  metadata?: Record<string, unknown>;
};

export type CommandContext = {
  incomingMessage: IncomingMessagePayload;
  group: {
    id: string;
    name: string;
    purpose: string | null;
  };
  member: {
    id: string;
    displayName: string;
    platformMemberId: string;
  };
};

export type CommandResult = {
  messages: OutgoingMessagePayload[];
  handled: boolean;
};
