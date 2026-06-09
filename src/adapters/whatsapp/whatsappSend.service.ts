import { MESSAGE_SAFETY_FALLBACK, validateMessage } from "../../safety/messageSafety";
import { getWhatsAppConfig, type WhatsAppConfig } from "./whatsapp.config";
import type { WhatsAppSendResult, WhatsAppSendTextMessageInput } from "./whatsapp.types";

type FetchLike = typeof fetch;

type SendOptions = {
  config?: WhatsAppConfig;
  fetchImpl?: FetchLike;
};

const getSafeMessage = (message: string): string => {
  const safety = validateMessage(message);

  return safety.safe ? safety.sanitizedMessage ?? message.trim() : MESSAGE_SAFETY_FALLBACK;
};

export const sendTextMessage = async (
  input: WhatsAppSendTextMessageInput,
  options: SendOptions = {},
): Promise<WhatsAppSendResult> => {
  const config = options.config ?? getWhatsAppConfig();

  if (!config.enabled) {
    return {
      status: "skipped",
      reason: "WhatsApp sending disabled.",
    };
  }

  if (input.recipientType === "group" && !config.groupsEnabled) {
    return {
      status: "skipped",
      reason: "WhatsApp group sending disabled.",
    };
  }

  if (!config.accessToken || !config.phoneNumberId) {
    return {
      status: "error",
      error: "WhatsApp access token or phone number ID is missing.",
    };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const url = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: input.recipientId,
      type: "text",
      text: {
        body: getSafeMessage(input.message),
      },
    }),
  });
  const data = (await response.json()) as { messages?: Array<{ id?: string }>; error?: { message?: string } };

  if (!response.ok) {
    return {
      status: "error",
      error: data.error?.message ?? "WhatsApp send request failed.",
    };
  }

  return {
    status: "sent",
    providerMessageId: data.messages?.[0]?.id,
    response: data,
  };
};
