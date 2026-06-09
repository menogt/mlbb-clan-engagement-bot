import type { WhatsAppParsedMessage, WhatsAppWebhookPayload } from "./whatsapp.types";

const DEFAULT_GROUP_NAME = "WhatsApp Clan Group";

type WhatsAppContact = {
  wa_id?: string;
  profile?: {
    name?: string;
  };
};

const getContactName = (contacts: WhatsAppContact[], senderExternalId: string) => {
  const contact = contacts.find((item) => item.wa_id === senderExternalId);

  return contact?.profile?.name ?? senderExternalId;
};

const parseTimestamp = (timestamp: string | undefined): string => {
  if (!timestamp) {
    return new Date().toISOString();
  }

  const numericTimestamp = Number(timestamp);

  if (Number.isFinite(numericTimestamp)) {
    return new Date(numericTimestamp * 1000).toISOString();
  }

  const parsed = new Date(timestamp);

  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
};

export const parseWhatsAppTextMessages = (payload: WhatsAppWebhookPayload): WhatsAppParsedMessage[] => {
  const parsedMessages: WhatsAppParsedMessage[] = [];

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      const contacts = value?.contacts ?? [];

      for (const message of value?.messages ?? []) {
        if (message.type !== "text" || !message.text?.body || !message.from) {
          continue;
        }

        // TODO: Replace this fallback with official group/chat metadata when group message support is available.
        const groupExternalId = message.from;

        parsedMessages.push({
          groupExternalId,
          groupName: DEFAULT_GROUP_NAME,
          senderExternalId: message.from,
          senderName: getContactName(contacts, message.from),
          message: message.text.body,
          timestamp: parseTimestamp(message.timestamp),
          platform: "whatsapp",
          providerMessageId: message.id,
          raw: message,
        });
      }
    }
  }

  return parsedMessages;
};
