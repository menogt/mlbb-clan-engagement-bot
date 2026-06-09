export type SafetyCheckResult = {
  safe: boolean;
  reason?: string;
  sanitizedMessage?: string;
};

const BLOCKED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(family|mother|father|parents|sister|brother)\b/i, reason: "family insults are not allowed" },
  { pattern: /\b(religion|muslim|christian|hindu|buddhist|church|mosque|temple)\b/i, reason: "religion-based comments are not allowed" },
  { pattern: /\b(race|ethnic|nationality|country|foreigner)\b/i, reason: "identity-based comments are not allowed" },
  { pattern: /\b(politic|president|government|party)\b/i, reason: "political insults are not allowed" },
  { pattern: /\b(poor|broke|salary|income|rich)\b/i, reason: "real-life income insults are not allowed" },
  { pattern: /\b(school|degree|educated|uneducated|stupid in real life)\b/i, reason: "education-level insults are not allowed" },
  { pattern: /\b(depression|mental|crazy|insane|trauma)\b/i, reason: "mental health and trauma topics are not allowed" },
  { pattern: /\b(girlfriend|boyfriend|wife|husband|relationship)\b/i, reason: "personal relationship insults are not allowed" },
  { pattern: /\b(disabled|disability)\b/i, reason: "disability insults are not allowed" },
  { pattern: /\b(kill yourself|self harm|suicide)\b/i, reason: "self-harm content is not allowed" },
  { pattern: /\b(die|dead in real life|death)\b/i, reason: "death-related insults are not allowed" },
  { pattern: /\b(sex|sexual|nude|naked)\b/i, reason: "sexual topics are not allowed" },
  { pattern: /\b(ugly|fat|skinny|body|face|appearance)\b/i, reason: "appearance and body insults are not allowed" },
  { pattern: /\b(i will hurt|threat|beat you|attack you)\b/i, reason: "threats are not allowed" },
  { pattern: /\bslur\b/i, reason: "slurs and hate speech are not allowed" },
];

const SAFE_GAMEPLAY_PATTERNS = [
  /\bretri\b/i,
  /\bmap awareness\b/i,
  /\broam diff\b/i,
  /\bfeeding\b/i,
  /\brecall\b/i,
  /\bclassic\b/i,
  /\branked\b/i,
  /\bEpic\b/i,
  /\bMythic\b/i,
  /\bjungle\b/i,
  /\bLord\b/i,
  /\btask\b/i,
  /\binactive\b/i,
  /\bmatch\b/i,
];

export const MESSAGE_SAFETY_FALLBACK =
  "Clan message blocked by safety filter. Even the bot knows not to cross the line.";

export const explainBlockReason = (message: string): string | null => {
  const blockedPattern = BLOCKED_PATTERNS.find(({ pattern }) => pattern.test(message));

  return blockedPattern?.reason ?? null;
};

export const isBlocked = (message: string): boolean => explainBlockReason(message) !== null;

export const sanitizeMessage = (message: string): string => {
  if (isBlocked(message)) {
    return MESSAGE_SAFETY_FALLBACK;
  }

  return message.trim();
};

export const validateMessage = (message: string): SafetyCheckResult => {
  const reason = explainBlockReason(message);

  if (reason) {
    return {
      safe: false,
      reason,
      sanitizedMessage: MESSAGE_SAFETY_FALLBACK,
    };
  }

  return {
    safe: true,
    reason: SAFE_GAMEPLAY_PATTERNS.some((pattern) => pattern.test(message))
      ? "gameplay-related roast"
      : "safe general clan message",
    sanitizedMessage: message.trim(),
  };
};

export const checkMessageSafety = validateMessage;

export const messageSafety = {
  validateMessage,
  sanitizeMessage,
  isBlocked,
  explainBlockReason,
  fallbackMessage: MESSAGE_SAFETY_FALLBACK,
};
