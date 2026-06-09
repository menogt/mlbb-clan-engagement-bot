import dotenv from "dotenv";

dotenv.config();

const parsePort = (value: string | undefined): number => {
  const parsed = Number(value ?? "3000");

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error("PORT must be a positive integer.");
  }

  return parsed;
};

const parseBoolean = (value: string | undefined, defaultValue = false): boolean => {
  if (value === undefined) {
    return defaultValue;
  }

  return value === "true";
};

export const env = {
  PORT: parsePort(process.env.PORT),
  DATABASE_URL: process.env.DATABASE_URL ?? "file:./dev.db",
  NODE_ENV: process.env.NODE_ENV ?? "development",
  AI_ENABLED: parseBoolean(process.env.AI_ENABLED),
  AI_PROVIDER: process.env.AI_PROVIDER ?? "template",
  AI_API_KEY: process.env.AI_API_KEY,
  AI_MODEL: process.env.AI_MODEL,
  WHATSAPP_ENABLED: parseBoolean(process.env.WHATSAPP_ENABLED),
  WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN,
  WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID,
  WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN,
  WHATSAPP_APP_SECRET: process.env.WHATSAPP_APP_SECRET,
  WHATSAPP_API_VERSION: process.env.WHATSAPP_API_VERSION ?? "v20.0",
  WHATSAPP_GROUPS_ENABLED: parseBoolean(process.env.WHATSAPP_GROUPS_ENABLED),
  WHATSAPP_BUSINESS_ACCOUNT_ID: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
  WHATSAPP_DEFAULT_TEST_RECIPIENT: process.env.WHATSAPP_DEFAULT_TEST_RECIPIENT,
} as const;
