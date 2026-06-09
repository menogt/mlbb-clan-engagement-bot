import type { InactivityLevel } from "../inactivity/inactivity.types";

export type MessageCategory =
  | "revival"
  | "reminder"
  | "roast"
  | "mission"
  | "fake_news"
  | "activity_comment"
  | "generic"
  | "hype"
  | "weekly_award";

export type MessageTone = "plain" | "funny" | "roast" | "motivational";

export type NumericRoastLevel = 0 | 1 | 2 | 3;

export type MessageTargetMember = {
  id?: string;
  displayName: string;
};

export type GenerateMessageRequest = {
  groupId: string;
  category: MessageCategory;
  tone?: MessageTone;
  roastLevel?: NumericRoastLevel;
  targetMember?: MessageTargetMember;
  context?: string;
  groupPurpose?: string | null;
  inactivityLevel?: InactivityLevel;
  reminderTitle?: string;
  metadata?: Record<string, unknown>;
};

export type RawGeneratedMessage = {
  text: string;
  source: "template" | "ai" | "fallback";
};

export type GeneratedMessageResult = {
  message: string;
  category: MessageCategory;
  safetyStatus: "allowed" | "blocked";
  blockReason?: string;
  fallbackUsed: boolean;
  source: "template" | "ai" | "fallback";
};

export type AIProvider = {
  generateMessage(request: GenerateMessageRequest): Promise<RawGeneratedMessage>;
};

