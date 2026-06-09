import { env } from "../../config/env";

export type WhatsAppConfig = {
  enabled: boolean;
  accessToken?: string;
  phoneNumberId?: string;
  verifyToken?: string;
  appSecret?: string;
  apiVersion: string;
  groupsEnabled: boolean;
  businessAccountId?: string;
  defaultTestRecipient?: string;
  configured: boolean;
};

export const getWhatsAppConfig = (): WhatsAppConfig => ({
  enabled: env.WHATSAPP_ENABLED,
  accessToken: env.WHATSAPP_ACCESS_TOKEN,
  phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
  verifyToken: env.WHATSAPP_VERIFY_TOKEN,
  appSecret: env.WHATSAPP_APP_SECRET,
  apiVersion: env.WHATSAPP_API_VERSION,
  groupsEnabled: env.WHATSAPP_GROUPS_ENABLED,
  businessAccountId: env.WHATSAPP_BUSINESS_ACCOUNT_ID,
  defaultTestRecipient: env.WHATSAPP_DEFAULT_TEST_RECIPIENT,
  configured: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
});

export const whatsappConfig = getWhatsAppConfig();
