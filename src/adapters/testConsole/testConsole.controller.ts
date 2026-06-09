import { Router } from "express";
import { ActivityEventType } from "@prisma/client";

import { activityService } from "../../modules/activity/activity.service";
import { aiService } from "../../modules/ai/ai.service";
import type { MessageCategory, NumericRoastLevel } from "../../modules/ai/ai.types";
import { commandsService } from "../../modules/commands/commands.service";
import { groupsService } from "../../modules/groups/groups.service";
import { inactivityService } from "../../modules/inactivity/inactivity.service";
import { membersService } from "../../modules/members/members.service";
import { remindersService } from "../../modules/reminders/reminders.service";
import { reportsService } from "../../modules/reports/reports.service";
import { schedulerService } from "../../modules/scheduler/scheduler.service";
import {
  createLegacyTestConsoleIncomingMessage,
  createTestConsoleIncomingMessage,
} from "./testConsole.adapter";
import type { TestConsoleGroupRequest, TestConsoleMessageRequest } from "./testConsole.types";

export const testConsoleRouter = Router();

testConsoleRouter.post("/messages", (request, response) => {
  const incomingMessage = createLegacyTestConsoleIncomingMessage(request.body ?? {});

  response.status(202).json({
    received: true,
    note: "Legacy test console message accepted. Use POST /test/message for Phase 3 command handling.",
    incomingMessage,
  });
});

testConsoleRouter.post("/group", async (request, response, next) => {
  try {
    const body = request.body as TestConsoleGroupRequest;
    const group = await groupsService.createGroup({
      platform: "testConsole",
      platformGroupId: body.groupExternalId ?? "test-whatsapp-group-1",
      name: body.groupName ?? "MLBB Clan",
      purpose: body.purpose,
    });

    response.status(201).json({
      group,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.post("/message", async (request, response, next) => {
  try {
    const body = request.body as TestConsoleMessageRequest;
    const incomingMessage = createTestConsoleIncomingMessage(body);

    const group = await groupsService.createGroup({
      platform: incomingMessage.platform,
      platformGroupId: incomingMessage.groupId,
      name: body.groupName ?? "MLBB Clan",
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

    response.status(200).json({
      received: true,
      group,
      member: activeMember,
      command: {
        handled: commandResult.handled,
      },
      botResponses: commandResult.messages,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/members", async (request, response, next) => {
  try {
    const members = await membersService.listMembersByGroup(request.params.groupId);

    response.json({
      members,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/activity", async (request, response, next) => {
  try {
    const activity = await activityService.listRecentActivityEvents({
      groupId: request.params.groupId,
    });

    response.json({
      activity,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/tasks", async (request, response, next) => {
  try {
    const reminders = await remindersService.listRemindersByGroup({
      groupId: request.params.groupId,
    });

    response.json({
      reminders,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/report/weekly", async (request, response, next) => {
  try {
    const report = await reportsService.generateWeeklyReport({
      groupId: request.params.groupId,
    });

    response.json(report);
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/awards", async (request, response, next) => {
  try {
    const awards = await reportsService.generateAwardResults({
      groupId: request.params.groupId,
    });

    response.json({
      awards,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/stats", async (request, response, next) => {
  try {
    const [groupStats, reminderStats] = await Promise.all([
      reportsService.getGroupActivityStats({
        groupId: request.params.groupId,
      }),
      reportsService.getReminderStats({
        groupId: request.params.groupId,
      }),
    ]);

    response.json({
      groupStats,
      reminderStats,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/leaderboard", async (request, response, next) => {
  try {
    const leaderboard = await reportsService.getLeaderboard({
      groupId: request.params.groupId,
    });

    response.json({
      leaderboard,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/silent", async (request, response, next) => {
  try {
    const silentMembers = await reportsService.getSilentMembers({
      groupId: request.params.groupId,
    });

    response.json({
      silentMembers,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/active", async (request, response, next) => {
  try {
    const members = await activityService.getActiveMembers({
      groupId: request.params.groupId,
    });

    response.json({
      inactiveAfterHours: activityService.inactiveAfterHours,
      members,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.get("/groups/:groupId/inactive", async (request, response, next) => {
  try {
    const members = await activityService.getInactiveMembers({
      groupId: request.params.groupId,
    });

    response.json({
      inactiveAfterHours: activityService.inactiveAfterHours,
      members,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.post("/reminders/check-due", async (request, response, next) => {
  try {
    const body = request.body as {
      groupId?: string;
      now?: string;
      markAsHandled?: boolean;
    };

    const messages = await schedulerService.getDueReminderMessages({
      groupId: body.groupId,
      now: body.now ? new Date(body.now) : undefined,
      markAsHandled: body.markAsHandled ?? false,
    });

    response.json({
      messages,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.post("/inactivity/check", async (request, response, next) => {
  try {
    const body = request.body as {
      groupExternalId?: string;
      now?: string;
      markAsSent?: boolean;
    };

    if (!body.groupExternalId) {
      response.status(400).json({
        error: "groupExternalId is required.",
      });
      return;
    }

    const group = await groupsService.getGroupByExternalId({
      platform: "testConsole",
      platformGroupId: body.groupExternalId,
    });

    if (!group) {
      response.status(404).json({
        error: "Group not found.",
      });
      return;
    }

    const status = await inactivityService.checkIfGroupIsInactive({
      groupId: group.id,
      now: body.now ? new Date(body.now) : undefined,
      markAsSent: body.markAsSent ?? true,
    });

    response.json(status);
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.post("/inactivity/check-all", async (request, response, next) => {
  try {
    const body = request.body as {
      now?: string;
      markAsSent?: boolean;
    };
    const payloads = await inactivityService.getInactiveGroupRevivalPayloads({
      now: body.now ? new Date(body.now) : undefined,
      markAsSent: body.markAsSent ?? true,
    });

    response.json({
      payloads,
    });
  } catch (error) {
    next(error);
  }
});

testConsoleRouter.post("/ai/generate", async (request, response, next) => {
  try {
    const body = request.body as {
      groupExternalId?: string;
      groupName?: string;
      category?: MessageCategory;
      targetMemberName?: string;
      roastLevel?: NumericRoastLevel;
      context?: string;
    };

    const group = await groupsService.createGroup({
      platform: "testConsole",
      platformGroupId: body.groupExternalId ?? "test-whatsapp-group-1",
      name: body.groupName ?? "MLBB Clan",
    });
    const members = body.targetMemberName ? await membersService.listMembersByGroup(group.id) : [];
    const targetMember = members.find(
      (member) => member.displayName.toLowerCase() === body.targetMemberName?.toLowerCase(),
    );
    const generated = await aiService.generateMessage({
      groupId: group.id,
      category: body.category ?? "generic",
      roastLevel: body.roastLevel ?? 2,
      context: body.context,
      groupPurpose: group.purpose,
      targetMember: body.targetMemberName
        ? {
            id: targetMember?.id,
            displayName: targetMember?.displayName ?? body.targetMemberName,
          }
        : undefined,
    });

    response.json(generated);
  } catch (error) {
    next(error);
  }
});
