import { MessageSource, MessageType, SafetyStatus } from "@prisma/client";

import { env } from "../../config/env";
import { prisma } from "../../database/prisma";
import { MESSAGE_SAFETY_FALLBACK, validateMessage } from "../../safety/messageSafety";
import type { AIProvider, GenerateMessageRequest, GeneratedMessageResult, MessageCategory } from "./ai.types";
import { ExternalAIProvider } from "./externalAIProvider";
import { TemplateMessageProvider } from "./templateMessageProvider";

const mapCategoryToMessageType = (category: MessageCategory): MessageType => {
  if (category === "revival") return MessageType.REVIVAL;
  if (category === "reminder") return MessageType.REMINDER_DUE;
  if (category === "roast") return MessageType.ROAST;
  if (category === "mission") return MessageType.MISSION;
  if (category === "fake_news") return MessageType.FAKE_NEWS;
  if (category === "activity_comment") return MessageType.ACTIVITY_COMMENT;
  if (category === "hype") return MessageType.HYPE;
  if (category === "weekly_award") return MessageType.WEEKLY_AWARD;
  return MessageType.GENERIC;
};

const mapSource = (source: "template" | "ai" | "fallback") => {
  if (source === "ai") return MessageSource.AI;
  if (source === "fallback") return MessageSource.FALLBACK;
  return MessageSource.TEMPLATE;
};

const getProvider = (): AIProvider => {
  if (env.AI_ENABLED && env.AI_PROVIDER && env.AI_PROVIDER !== "template") {
    return new ExternalAIProvider();
  }

  return new TemplateMessageProvider();
};

export const aiService = {
  async generateMessage(request: GenerateMessageRequest): Promise<GeneratedMessageResult> {
    const provider = getProvider();
    let raw = await provider.generateMessage(request);
    const safety = validateMessage(raw.text);
    const fallbackUsed = !safety.safe;
    const finalMessage = safety.safe ? safety.sanitizedMessage ?? raw.text.trim() : MESSAGE_SAFETY_FALLBACK;

    if (fallbackUsed) {
      raw = {
        text: raw.text,
        source: "fallback",
      };
    }

    await prisma.generatedMessageLog.create({
      data: {
        groupId: request.groupId,
        memberId: request.targetMember?.id,
        messageType: mapCategoryToMessageType(request.category),
        source: mapSource(raw.source),
        prompt: request.context,
        rawOutput: raw.text,
        finalText: finalMessage,
        safetyStatus: fallbackUsed ? SafetyStatus.FALLBACK_USED : SafetyStatus.APPROVED,
        metadata: {
          category: request.category,
          tone: request.tone,
          roastLevel: request.roastLevel,
          groupPurpose: request.groupPurpose,
          inactivityLevel: request.inactivityLevel,
          reminderTitle: request.reminderTitle,
          ...request.metadata,
        },
      },
    });

    return {
      message: finalMessage,
      category: request.category,
      safetyStatus: fallbackUsed ? "blocked" : "allowed",
      blockReason: safety.reason,
      fallbackUsed,
      source: raw.source,
    };
  },

  generateRevivalMessage(request: Omit<GenerateMessageRequest, "category">) {
    return this.generateMessage({
      ...request,
      category: "revival",
    });
  },

  generateReminderMessage(request: Omit<GenerateMessageRequest, "category">) {
    return this.generateMessage({
      ...request,
      category: "reminder",
    });
  },

  generateRoastMessage(request: Omit<GenerateMessageRequest, "category">) {
    return this.generateMessage({
      ...request,
      category: "roast",
    });
  },

  generateMissionMessage(request: Omit<GenerateMessageRequest, "category">) {
    return this.generateMessage({
      ...request,
      category: "mission",
    });
  },

  generateFakeNewsMessage(request: Omit<GenerateMessageRequest, "category">) {
    return this.generateMessage({
      ...request,
      category: "fake_news",
    });
  },
};
