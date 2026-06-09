import { sendTextMessage } from "./whatsappSend.service";
import type { WhatsAppSendResult, WhatsAppSendTextMessageInput } from "./whatsapp.types";

export const sendWhatsAppMessage = async (input: WhatsAppSendTextMessageInput): Promise<WhatsAppSendResult> =>
  sendTextMessage(input);
