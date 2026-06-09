export type WhatsAppWebhookVerificationQuery = {
  "hub.mode"?: string;
  "hub.challenge"?: string;
  "hub.verify_token"?: string;
};

export type WhatsAppWebhookPayload = {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        messaging_product?: string;
        metadata?: {
          display_phone_number?: string;
          phone_number_id?: string;
        };
        contacts?: Array<{
          wa_id?: string;
          profile?: {
            name?: string;
          };
        }>;
        messages?: Array<{
          from?: string;
          id?: string;
          timestamp?: string;
          type?: string;
          text?: {
            body?: string;
          };
        }>;
      };
    }>;
  }>;
};

export type WhatsAppInternalMessage = {
  groupExternalId: string;
  groupName: string;
  senderExternalId: string;
  senderName: string;
  message: string;
  timestamp: string;
  platform: "whatsapp";
  raw?: unknown;
};

export type WhatsAppParsedMessage = WhatsAppInternalMessage & {
  providerMessageId?: string;
};

export type WhatsAppRecipientType = "individual" | "group";

export type WhatsAppSendTextMessageInput = {
  recipientId: string;
  message: string;
  recipientType: WhatsAppRecipientType;
};

export type WhatsAppSendResult =
  | {
      status: "skipped";
      reason: string;
    }
  | {
      status: "error";
      error: string;
    }
  | {
      status: "sent";
      providerMessageId?: string;
      response: unknown;
    };
