import type { RequestHandler } from "express";

import type { RawBodyRequest } from "../../app";
import { getWhatsAppConfig } from "./whatsapp.config";
import { processWhatsAppInternalMessage } from "./whatsappAdapter";
import { parseWhatsAppTextMessages } from "./whatsappMessageParser";
import { sendTextMessage } from "./whatsappSend.service";
import { verifyWhatsAppSignature } from "./whatsappSignature";
import type { WhatsAppWebhookPayload, WhatsAppWebhookVerificationQuery } from "./whatsapp.types";

export const verifyWebhookChallenge = (
  query: WhatsAppWebhookVerificationQuery,
  expectedVerifyToken?: string,
): string | null => {
  if (
    query["hub.mode"] === "subscribe" &&
    query["hub.verify_token"] &&
    expectedVerifyToken &&
    query["hub.verify_token"] === expectedVerifyToken &&
    query["hub.challenge"]
  ) {
    return query["hub.challenge"];
  }

  return null;
};

export const verifyWhatsAppWebhook: RequestHandler = (request, response) => {
  const challenge = verifyWebhookChallenge(request.query as WhatsAppWebhookVerificationQuery, getWhatsAppConfig().verifyToken);

  if (!challenge) {
    response.status(403).json({
      error: "WhatsApp webhook verification failed.",
    });
    return;
  }

  response.status(200).send(challenge);
};

export const getWhatsAppStatus: RequestHandler = (_request, response) => {
  const config = getWhatsAppConfig();

  response.json({
    whatsappEnabled: config.enabled,
    groupsEnabled: config.groupsEnabled,
    configured: config.configured,
    apiVersion: config.apiVersion,
  });
};

export const receiveWhatsAppWebhook: RequestHandler = async (request, response, next) => {
  try {
    const config = getWhatsAppConfig();
    const rawBody = (request as RawBodyRequest).rawBody ?? Buffer.from(JSON.stringify(request.body ?? {}));

    if (!verifyWhatsAppSignature(rawBody, request.headers["x-hub-signature-256"], config.appSecret)) {
      response.status(403).json({
        error: "Invalid WhatsApp webhook signature.",
      });
      return;
    }

    const parsedMessages = parseWhatsAppTextMessages(request.body as WhatsAppWebhookPayload);
    const sendResults = [];
    let responseCount = 0;

    for (const parsedMessage of parsedMessages) {
      const outgoingMessages = await processWhatsAppInternalMessage(parsedMessage);
      responseCount += outgoingMessages.length;

      for (const outgoingMessage of outgoingMessages) {
        const shouldSendToGroup = config.groupsEnabled && outgoingMessage.messageType !== "direct_message";
        const recipientId = shouldSendToGroup
          ? parsedMessage.groupExternalId
          : outgoingMessage.recipientId ?? parsedMessage.senderExternalId;

        sendResults.push(
          await sendTextMessage({
            recipientId,
            message: outgoingMessage.text,
            recipientType: shouldSendToGroup ? "group" : "individual",
          }),
        );
      }
    }

    response.status(200).json({
      received: true,
      parsedMessages: parsedMessages.length,
      responses: responseCount,
      sendResults,
    });
  } catch (error) {
    next(error);
  }
};
