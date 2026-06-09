-- CreateTable
CREATE TABLE "groups" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platformGroupId" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'testConsole',
    "name" TEXT NOT NULL,
    "purpose" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "members" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "platformMemberId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActiveAt" DATETIME,
    "totalMessages" INTEGER NOT NULL DEFAULT 0,
    "remindersCompleted" INTEGER NOT NULL DEFAULT 0,
    "remindersMissed" INTEGER NOT NULL DEFAULT 0,
    "roastLevel" TEXT NOT NULL DEFAULT 'NORMAL',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "members_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "activity_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "memberId" TEXT,
    "type" TEXT NOT NULL,
    "messageText" TEXT,
    "metadata" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "activity_events_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "activity_events_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reminders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "reminderType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdByMemberId" TEXT,
    "assignedMemberId" TEXT,
    "dueAt" DATETIME NOT NULL,
    "sentAt" DATETIME,
    "completedAt" DATETIME,
    "cancelledAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "reminders_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reminders_createdByMemberId_fkey" FOREIGN KEY ("createdByMemberId") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reminders_assignedMemberId_fkey" FOREIGN KEY ("assignedMemberId") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "bot_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "botEnabled" BOOLEAN NOT NULL DEFAULT true,
    "inactivitySoftHours" INTEGER NOT NULL DEFAULT 6,
    "inactivityStrongHours" INTEGER NOT NULL DEFAULT 24,
    "inactivityEventHours" INTEGER NOT NULL DEFAULT 72,
    "roastLevel" TEXT NOT NULL DEFAULT 'NORMAL',
    "reminderStyle" TEXT NOT NULL DEFAULT 'FUNNY',
    "aiEnabled" BOOLEAN NOT NULL DEFAULT false,
    "weeklyReportDay" TEXT,
    "weeklyReportTime" TEXT,
    "allowedCommandRoles" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "bot_settings_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "generated_message_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "memberId" TEXT,
    "messageType" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "prompt" TEXT,
    "rawOutput" TEXT,
    "finalText" TEXT NOT NULL,
    "safetyStatus" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "generated_message_logs_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "generated_message_logs_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "command_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "memberId" TEXT,
    "commandName" TEXT NOT NULL,
    "rawText" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "command_logs_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "command_logs_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "groups_isActive_idx" ON "groups"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "groups_platform_platformGroupId_key" ON "groups"("platform", "platformGroupId");

-- CreateIndex
CREATE INDEX "members_lastActiveAt_idx" ON "members"("lastActiveAt");

-- CreateIndex
CREATE INDEX "members_status_idx" ON "members"("status");

-- CreateIndex
CREATE INDEX "members_role_idx" ON "members"("role");

-- CreateIndex
CREATE UNIQUE INDEX "members_groupId_platformMemberId_key" ON "members"("groupId", "platformMemberId");

-- CreateIndex
CREATE INDEX "activity_events_groupId_createdAt_idx" ON "activity_events"("groupId", "createdAt");

-- CreateIndex
CREATE INDEX "activity_events_memberId_idx" ON "activity_events"("memberId");

-- CreateIndex
CREATE INDEX "activity_events_type_idx" ON "activity_events"("type");

-- CreateIndex
CREATE INDEX "reminders_groupId_status_idx" ON "reminders"("groupId", "status");

-- CreateIndex
CREATE INDEX "reminders_dueAt_idx" ON "reminders"("dueAt");

-- CreateIndex
CREATE INDEX "reminders_assignedMemberId_idx" ON "reminders"("assignedMemberId");

-- CreateIndex
CREATE INDEX "reminders_createdByMemberId_idx" ON "reminders"("createdByMemberId");

-- CreateIndex
CREATE UNIQUE INDEX "bot_settings_groupId_key" ON "bot_settings"("groupId");

-- CreateIndex
CREATE INDEX "bot_settings_botEnabled_idx" ON "bot_settings"("botEnabled");

-- CreateIndex
CREATE INDEX "generated_message_logs_groupId_createdAt_idx" ON "generated_message_logs"("groupId", "createdAt");

-- CreateIndex
CREATE INDEX "generated_message_logs_messageType_idx" ON "generated_message_logs"("messageType");

-- CreateIndex
CREATE INDEX "generated_message_logs_safetyStatus_idx" ON "generated_message_logs"("safetyStatus");

-- CreateIndex
CREATE INDEX "command_logs_groupId_createdAt_idx" ON "command_logs"("groupId", "createdAt");

-- CreateIndex
CREATE INDEX "command_logs_commandName_idx" ON "command_logs"("commandName");

-- CreateIndex
CREATE INDEX "command_logs_status_idx" ON "command_logs"("status");
