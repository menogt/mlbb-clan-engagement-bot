import { Router } from "express";

import { getWhatsAppStatus, receiveWhatsAppWebhook, verifyWhatsAppWebhook } from "./whatsappWebhook.controller";

export const whatsappWebhookRouter = Router();

whatsappWebhookRouter.get("/", verifyWhatsAppWebhook);
whatsappWebhookRouter.get("/status", getWhatsAppStatus);
whatsappWebhookRouter.post("/", receiveWhatsAppWebhook);
