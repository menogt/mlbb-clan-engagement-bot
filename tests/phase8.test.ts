import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestConsoleIncomingMessage } from "../src/adapters/testConsole/testConsole.adapter";
import { mapWhatsAppToIncomingMessage, processWhatsAppInternalMessage } from "../src/adapters/whatsapp/whatsappAdapter";
import type { WhatsAppConfig } from "../src/adapters/whatsapp/whatsapp.config";
import { parseWhatsAppTextMessages } from "../src/adapters/whatsapp/whatsappMessageParser";
import { sendTextMessage } from "../src/adapters/whatsapp/whatsappSend.service";
import { createWhatsAppSignature, verifyWhatsAppSignature } from "../src/adapters/whatsapp/whatsappSignature";
import { verifyWebhookChallenge } from "../src/adapters/whatsapp/whatsappWebhook.controller";
import type { WhatsAppWebhookPayload } from "../src/adapters/whatsapp/whatsapp.types";
import { prisma } from "../src/database/prisma";

const cleanDatabase = async () => {
  await prisma.commandLog.deleteMany();
  await prisma.generatedMessageLog.deleteMany();
  await prisma.activityEvent.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.member.deleteMany();
  await prisma.botSetting.deleteMany();
  await prisma.group.deleteMany();
};

const sampleWebhookPayload: WhatsAppWebhookPayload = {
  object: "whatsapp_business_account",
  entry: [
    {
      id: "business-account-1",
      changes: [
        {
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: {
              phone_number_id: "phone-number-1",
            },
            contacts: [
              {
                wa_id: "94770000000",
                profile: {
                  name: "Meno",
                },
              },
            ],
            messages: [
              {
                from: "94770000000",
                id: "wamid.test",
                timestamp: "1781006400",
                type: "text",
                text: {
                  body: "/mission",
                },
              },
            ],
          },
        },
      ],
    },
  ],
};

const enabledConfig: WhatsAppConfig = {
  enabled: true,
  accessToken: "test-token",
  phoneNumberId: "phone-id",
  verifyToken: "verify-token",
  apiVersion: "v20.0",
  groupsEnabled: false,
  configured: true,
};

beforeEach(async () => {
  await cleanDatabase();
});

describe("Phase 8 WhatsApp adapter", () => {
  it("verifies webhook challenges when the token matches", () => {
    const challenge = verifyWebhookChallenge(
      {
        "hub.mode": "subscribe",
        "hub.verify_token": "verify-token",
        "hub.challenge": "challenge-123",
      },
      "verify-token",
    );

    expect(challenge).toBe("challenge-123");
  });

  it("rejects webhook verification when the token does not match", () => {
    const challenge = verifyWebhookChallenge(
      {
        "hub.mode": "subscribe",
        "hub.verify_token": "wrong-token",
        "hub.challenge": "challenge-123",
      },
      "verify-token",
    );

    expect(challenge).toBeNull();
  });

  it("returns no parsed messages for unsupported webhook payloads", () => {
    expect(parseWhatsAppTextMessages({ object: "whatsapp_business_account", entry: [] })).toEqual([]);
    expect(
      parseWhatsAppTextMessages({
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [{ from: "94770000000", type: "image" }],
                },
              },
            ],
          },
        ],
      }),
    ).toEqual([]);
  });

  it("parses incoming WhatsApp text messages", () => {
    const parsed = parseWhatsAppTextMessages(sampleWebhookPayload);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      groupExternalId: "94770000000",
      groupName: "WhatsApp Clan Group",
      senderExternalId: "94770000000",
      senderName: "Meno",
      message: "/mission",
      platform: "whatsapp",
      providerMessageId: "wamid.test",
    });
  });

  it("maps parsed WhatsApp messages to the internal command message shape", () => {
    const parsed = parseWhatsAppTextMessages(sampleWebhookPayload)[0];
    const incomingMessage = mapWhatsAppToIncomingMessage(parsed);

    expect(incomingMessage).toMatchObject({
      platform: "whatsapp",
      groupId: "94770000000",
      senderId: "94770000000",
      senderName: "Meno",
      text: "/mission",
    });
    expect(incomingMessage.timestamp).toBeInstanceOf(Date);
  });

  it("skips sending when WhatsApp is disabled", async () => {
    const sendResult = await sendTextMessage(
      {
        recipientId: "94770000000",
        message: "hello",
        recipientType: "individual",
      },
      {
        config: {
          ...enabledConfig,
          enabled: false,
        },
      },
    );

    expect(sendResult).toEqual({
      status: "skipped",
      reason: "WhatsApp sending disabled.",
    });
  });

  it("returns a structured error when send config is missing", async () => {
    const sendResult = await sendTextMessage(
      {
        recipientId: "94770000000",
        message: "hello",
        recipientType: "individual",
      },
      {
        config: {
          ...enabledConfig,
          accessToken: undefined,
          configured: false,
        },
      },
    );

    expect(sendResult).toEqual({
      status: "error",
      error: "WhatsApp access token or phone number ID is missing.",
    });
  });

  it("sends text messages through a mocked WhatsApp request", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        messages: [{ id: "wamid.sent" }],
      }),
    ) as unknown as typeof fetch;

    const sendResult = await sendTextMessage(
      {
        recipientId: "94770000000",
        message: "safe MLBB task",
        recipientType: "individual",
      },
      {
        config: enabledConfig,
        fetchImpl,
      },
    );

    expect(sendResult).toMatchObject({
      status: "sent",
      providerMessageId: "wamid.sent",
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://graph.facebook.com/v20.0/phone-id/messages",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("verifies WhatsApp webhook signatures", () => {
    const rawBody = JSON.stringify(sampleWebhookPayload);
    const signature = createWhatsAppSignature(rawBody, "secret");

    expect(verifyWhatsAppSignature(rawBody, signature, "secret")).toBe(true);
    expect(verifyWhatsAppSignature(rawBody, signature, "wrong-secret")).toBe(false);
  });

  it("processes a WhatsApp /mission command through the adapter", async () => {
    const parsed = parseWhatsAppTextMessages(sampleWebhookPayload)[0];
    const responses = await processWhatsAppInternalMessage(parsed);

    expect(responses).toHaveLength(1);
    expect(responses[0]).toMatchObject({
      platform: "whatsapp",
      messageType: "reply",
    });
    expect(responses[0].text.toLowerCase()).toContain("clan mission");
  });

  it("keeps the test console adapter behavior intact", () => {
    const incomingMessage = createTestConsoleIncomingMessage({
      groupExternalId: "test-whatsapp-group-1",
      senderExternalId: "user-1",
      senderName: "Meno",
      message: "/mission",
    });

    expect(incomingMessage).toMatchObject({
      platform: "testConsole",
      groupId: "test-whatsapp-group-1",
      senderId: "user-1",
      text: "/mission",
    });
  });
});
