import { ActivityEventType } from "@prisma/client";

import { activityService } from "../../modules/activity/activity.service";
import { commandsService } from "../../modules/commands/commands.service";
import type { IncomingMessagePayload, OutgoingMessagePayload } from "../../modules/commands/commands.types";
import { groupsService } from "../../modules/groups/groups.service";
import { membersService } from "../../modules/members/members.service";
import type { WhatsAppInternalMessage } from "./whatsapp.types";

export const mapWhatsAppToIncomingMessage = (message: WhatsAppInternalMessage): IncomingMessagePayload => ({
  platform: "whatsapp",
  groupId: message.groupExternalId,
  senderId: message.senderExternalId,
  senderName: message.senderName,
  text: message.message,
  timestamp: new Date(message.timestamp),
  raw: message,
});

export const processWhatsAppInternalMessage = async (
  message: WhatsAppInternalMessage,
): Promise<OutgoingMessagePayload[]> => {
  const incomingMessage = mapWhatsAppToIncomingMessage(message);
  const group = await groupsService.createGroup({
    platform: "whatsapp",
    platformGroupId: message.groupExternalId,
    name: message.groupName,
  });
  const registeredMember = await membersService.registerMember({
    groupId: group.id,
    platformMemberId: incomingMessage.senderId,
    displayName: incomingMessage.senderName,
  });
  const activeMember = await membersService.recordMessageActivity({
    groupId: group.id,
    platformMemberId: incomingMessage.senderId,
    messageText: incomingMessage.text,
    activeAt: incomingMessage.timestamp,
  });

  await activityService.logActivityEvent({
    groupId: group.id,
    memberId: activeMember.id,
    type: ActivityEventType.MESSAGE_SENT,
    messageText: incomingMessage.text,
    metadata: {
      platform: incomingMessage.platform,
      platformGroupId: incomingMessage.groupId,
      platformMemberId: incomingMessage.senderId,
    },
    createdAt: incomingMessage.timestamp,
  });

  if (incomingMessage.text.trim().startsWith("/")) {
    await activityService.logActivityEvent({
      groupId: group.id,
      memberId: activeMember.id,
      type: ActivityEventType.COMMAND_USED,
      messageText: incomingMessage.text,
      metadata: {
        platform: incomingMessage.platform,
      },
      createdAt: incomingMessage.timestamp,
    });
  }

  const commandResult = await commandsService.handleIncomingMessage({
    incomingMessage,
    group,
    member: {
      id: registeredMember.id,
      displayName: registeredMember.displayName,
      platformMemberId: registeredMember.platformMemberId,
    },
  });

  return commandResult.messages;
};
