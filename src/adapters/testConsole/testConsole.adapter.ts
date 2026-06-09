import type { IncomingMessagePayload } from "../../modules/commands/commands.types";
import type { LegacyTestConsoleMessageRequest, TestConsoleMessageRequest } from "./testConsole.types";

export const createLegacyTestConsoleIncomingMessage = (
  body: LegacyTestConsoleMessageRequest,
): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: body.groupId ?? "local-mlbb-clan",
  senderId: body.senderId ?? "local-user",
  senderName: body.senderName ?? "Local Player",
  text: body.text ?? "",
  timestamp: new Date(),
  raw: body,
});

export const createTestConsoleIncomingMessage = (
  body: TestConsoleMessageRequest,
): IncomingMessagePayload => ({
  platform: "testConsole",
  groupId: body.groupExternalId ?? "test-whatsapp-group-1",
  senderId: body.senderExternalId ?? "test-user-1",
  senderName: body.senderName ?? "Local Player",
  text: body.message ?? "",
  timestamp: body.timestamp ? new Date(body.timestamp) : new Date(),
  raw: body,
});
