# Database Schema

This document describes the planned database models for MLBB Clan Engagement Bot.

The MVP will use SQLite through Prisma ORM. The schema should be designed so it can later move to PostgreSQL with minimal changes.

## Group

Stores a clan group or chat.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| platformGroupId | string | Group ID from WhatsApp, Discord, test console, etc. |
| platform | string | `testConsole`, `whatsapp`, `discord`, `telegram` |
| name | string | Display name of the group |
| purpose | string nullable | Admin-defined group purpose |
| isActive | boolean | Whether the bot is active for this group |
| createdAt | datetime | Group record creation time |
| updatedAt | datetime | Last update time |

Relationships:

- A group has many members.
- A group has many reminders.
- A group has many activity events.
- A group has one bot setting record.
- A group has many generated message logs.
- A group may have many weekly reports.

Index suggestions:

- Unique index on `platform` and `platformGroupId`
- Index on `isActive`

## Member

Stores a member inside a group.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| platformMemberId | string | User ID from the chat platform |
| displayName | string | Member display name |
| role | enum | `admin` or `member` |
| joinedAt | datetime | Join date |
| lastActiveAt | datetime nullable | Last message or command time |
| totalMessages | integer | Count of tracked messages |
| remindersCompleted | integer | Completed reminder count |
| remindersMissed | integer | Missed reminder count |
| roastLevel | integer | Member-specific roast level if needed |
| status | enum | `active`, `inactive`, `left`, `unknown` |
| createdAt | datetime | Record creation time |
| updatedAt | datetime | Last update time |

Relationships:

- A member belongs to a group.
- A member can create many reminders.
- A member can be assigned many reminders.
- A member can trigger many activity events.
- A member can use many commands.

Index suggestions:

- Unique index on `groupId` and `platformMemberId`
- Index on `lastActiveAt`
- Index on `status`
- Index on `role`

## ActivityEvent

Stores events that happen in the group.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| memberId | string nullable | Related member, if applicable |
| type | enum | Event type |
| messageText | string nullable | Optional stored message or command text |
| metadata | json nullable | Extra structured details |
| createdAt | datetime | Event time |

Example event types:

- `message_sent`
- `command_used`
- `reminder_created`
- `reminder_completed`
- `reminder_cancelled`
- `member_mentioned`
- `member_became_inactive`
- `group_became_inactive`
- `bot_revival_message_sent`
- `weekly_report_generated`

Relationships:

- An activity event belongs to a group.
- An activity event may belong to a member.

Index suggestions:

- Index on `groupId` and `createdAt`
- Index on `type`
- Index on `memberId`

## Reminder

Stores group and personal reminders.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| title | string | Short reminder title |
| description | string nullable | Optional longer details |
| reminderType | enum | `group` or `personal` |
| status | enum | `pending`, `sent`, `completed`, `cancelled`, `overdue` |
| createdByMemberId | string | Member who created the reminder |
| assignedMemberId | string nullable | Member assigned to the reminder |
| dueAt | datetime | When the reminder should fire |
| sentAt | datetime nullable | When the bot sent the reminder |
| completedAt | datetime nullable | When the reminder was completed |
| cancelledAt | datetime nullable | When the reminder was cancelled |
| createdAt | datetime | Record creation time |
| updatedAt | datetime | Last update time |

Relationships:

- A reminder belongs to a group.
- A reminder belongs to the member who created it.
- A reminder may be assigned to a member.

Index suggestions:

- Index on `groupId` and `status`
- Index on `dueAt`
- Index on `assignedMemberId`
- Index on `createdByMemberId`

## BotSetting

Stores admin-controlled settings for a group.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| botEnabled | boolean | Whether the bot responds in the group |
| inactivitySoftHours | integer | Soft revival threshold |
| inactivityStrongHours | integer | Strong revival threshold |
| inactivityEventHours | integer | Revival event threshold |
| roastLevel | integer | `0`, `1`, `2`, or `3` |
| reminderStyle | enum | `plain`, `funny`, `roast`, `motivational` |
| aiEnabled | boolean | Whether AI generation is enabled |
| weeklyReportDay | string nullable | Example: `sunday` |
| weeklyReportTime | string nullable | Example: `20:00` |
| allowedCommandRoles | json nullable | Role permissions by command |
| createdAt | datetime | Record creation time |
| updatedAt | datetime | Last update time |

Relationships:

- A bot setting record belongs to one group.

Index suggestions:

- Unique index on `groupId`
- Index on `botEnabled`

## GeneratedMessageLog

Stores bot-generated messages for debugging, safety review, and analytics.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| memberId | string nullable | Target or triggering member |
| messageType | enum | Message category |
| source | enum | `template`, `ai`, `fallback` |
| prompt | string nullable | AI prompt or generation context |
| rawOutput | string nullable | Original AI output before safety filter |
| finalText | string | Final approved message |
| safetyStatus | enum | `approved`, `blocked`, `fallback_used` |
| metadata | json nullable | Extra generation details |
| createdAt | datetime | Generation time |

Example message types:

- `revival`
- `reminder_confirmation`
- `reminder_due`
- `weekly_award`
- `weekly_report`
- `roast`
- `mission`
- `fake_news`

Relationships:

- A generated message log belongs to a group.
- A generated message log may relate to a member.

Index suggestions:

- Index on `groupId` and `createdAt`
- Index on `messageType`
- Index on `safetyStatus`

## WeeklyReport

Optional model for storing generated weekly reports.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| weekStart | datetime | Start of report period |
| weekEnd | datetime | End of report period |
| totalMessages | integer | Total group messages |
| mostActiveMemberId | string nullable | Member with most messages |
| mostSilentMemberId | string nullable | Member with least activity |
| mostTasksCompletedMemberId | string nullable | Member with most completed reminders |
| mostMissedRemindersMemberId | string nullable | Member with most missed reminders |
| reportText | string | Final report text |
| awards | json nullable | Award data |
| createdAt | datetime | Report creation time |

Relationships:

- A weekly report belongs to a group.
- A weekly report may reference multiple members.

Index suggestions:

- Index on `groupId` and `weekStart`
- Unique index on `groupId`, `weekStart`, and `weekEnd`

## CommandLog

Optional model for storing command usage.

Fields:

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Internal unique ID |
| groupId | string | Related group |
| memberId | string nullable | Member who used the command |
| commandName | string | Example: `/remind` |
| rawText | string | Full command text |
| status | enum | `success`, `failed`, `denied` |
| errorMessage | string nullable | Failure reason |
| createdAt | datetime | Command time |

Relationships:

- A command log belongs to a group.
- A command log may belong to a member.

Index suggestions:

- Index on `groupId` and `createdAt`
- Index on `commandName`
- Index on `status`

## Enum Ideas

### MemberRole

- `admin`
- `member`

### MemberStatus

- `active`
- `inactive`
- `left`
- `unknown`

### ReminderType

- `group`
- `personal`

### ReminderStatus

- `pending`
- `sent`
- `completed`
- `cancelled`
- `overdue`

### ActivityEventType

- `message_sent`
- `command_used`
- `reminder_created`
- `reminder_completed`
- `reminder_cancelled`
- `member_mentioned`
- `member_became_inactive`
- `group_became_inactive`
- `bot_revival_message_sent`
- `weekly_report_generated`

### ReminderStyle

- `plain`
- `funny`
- `roast`
- `motivational`

### MessageSource

- `template`
- `ai`
- `fallback`

### SafetyStatus

- `approved`
- `blocked`
- `fallback_used`

