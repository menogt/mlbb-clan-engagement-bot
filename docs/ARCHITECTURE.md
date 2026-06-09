# Architecture

MLBB Clan Engagement Bot should be built as a modular backend application with a clean separation between core bot logic and messaging platforms.

The main rule is simple: the core bot should not depend directly on WhatsApp.

## System Architecture

```text
External Message Source
-> Messaging Adapter
-> Command Parser
-> Bot Services
-> Database
-> Message Generator
-> Safety Filter
-> Messaging Adapter
-> External Chat Platform
```

Background jobs such as reminders and inactivity checks use the same service layer:

```text
Scheduler
-> Reminder Service / Activity Service
-> Message Generator
-> Safety Filter
-> Messaging Adapter
```

## Main Modules

### Groups

Responsible for group-level data.

Responsibilities:

- Store group identity
- Store group purpose
- Store group status
- Read and update group settings
- Provide group context to other services

### Members

Responsible for clan member records.

Responsibilities:

- Register members
- Track roles
- Track last active time
- Track total messages
- Track reminder stats
- Mark members active or inactive

### Activity

Responsible for event tracking and analytics.

Responsibilities:

- Record messages
- Record command usage
- Record reminder events
- Record inactivity events
- Provide activity summaries for reports

### Reminders

Responsible for task and reminder management.

Responsibilities:

- Create reminders
- Assign reminders to a group or member
- List pending reminders
- Mark reminders completed
- Cancel reminders
- Find reminders due soon or overdue

### Commands

Responsible for parsing and routing user commands.

Responsibilities:

- Detect command name
- Parse command arguments
- Validate permissions
- Call the correct service
- Return response payloads

### Scheduler

Responsible for periodic checks.

Responsibilities:

- Check due reminders
- Check group inactivity
- Trigger weekly reports
- Return message payloads for adapters to send

The scheduler should not know how WhatsApp works.

### AI Message Generator

Responsible for generating or selecting bot messages.

Responsibilities:

- Return template-based messages in the MVP
- Later call an AI provider when enabled
- Support message types such as reminders, roasts, reports, and revival messages
- Fall back to templates when AI fails
- Send all generated output through safety checks

### Safety

Responsible for preventing harmful messages.

Responsibilities:

- Block banned topics
- Enforce allowed roast categories
- Sanitize generated messages
- Provide fallback messages
- Keep tone funny but not abusive

### Reports

Responsible for summaries and awards.

Responsibilities:

- Weekly report generation
- Activity ranking
- Inactive member summaries
- Reminder completion summaries
- Weekly awards

### Adapters

Responsible for platform-specific message input and output.

Initial adapters:

- `testConsole`: local development and testing
- `whatsapp`: official WhatsApp Business Platform webhook and send API adapter

Possible future adapters:

- Discord
- Telegram

## Adapter Pattern

The adapter pattern lets the bot support different messaging platforms without rewriting the core application.

The core bot should work with generic message objects.

Example incoming message payload:

```text
groupId
senderId
senderName
text
timestamp
platform
```

Example outgoing message payload:

```text
groupId
recipientId optional
text
messageType
metadata optional
```

The WhatsApp adapter translates WhatsApp-specific events into these generic payloads. The test console adapter does the same for local testing.

## Why WhatsApp Should Be Separate

WhatsApp integrations can be difficult to test, deploy, and maintain. This project uses the official WhatsApp Business Platform style only. It should not use unofficial WhatsApp Web automation, QR session libraries, or browser scraping.

Keeping WhatsApp separate gives the project several benefits:

- Core logic can be tested without WhatsApp.
- Reminder and inactivity logic stays stable.
- Future Discord or Telegram support becomes easier.
- Bugs are easier to isolate.
- The project remains portfolio-friendly before platform integration is complete.

## Command Flow

Example: a user sends `/purpose`.

```text
Adapter receives message
-> Converts message to generic payload
-> Command parser detects /purpose
-> Permission check runs
-> Group service fetches group purpose
-> Response payload is created
-> Adapter sends response
```

## Reminder Flow

Example: a user creates a group reminder.

```text
User sends /remind group Custom match tonight at 9pm
-> Adapter receives message
-> Command parser extracts reminder details
-> Reminder service validates date and text
-> Reminder is saved as pending
-> Message generator creates confirmation text
-> Safety filter approves text
-> Adapter sends confirmation
```

When the reminder is due:

```text
Scheduler checks pending reminders
-> Reminder service finds due reminders
-> Message generator creates reminder text
-> Safety filter approves text
-> Reminder status is updated if needed
-> Adapter sends reminder message
```

## Inactivity Flow

Example: no group messages for 24 hours.

```text
Scheduler checks group activity
-> Activity service finds last group message
-> Inactivity rule is matched
-> Message generator creates revival message
-> Safety filter approves text
-> Activity event is recorded
-> Adapter sends revival message
```

## AI Generation Flow

Example: the bot needs a funny revival message.

```text
Service requests message
-> AI module checks settings
-> If AI is disabled, use template message
-> If AI is enabled, call provider
-> Safety filter checks generated text
-> If unsafe, use safe fallback template
-> Return final message payload
```

The MVP should use templates first. AI provider integration can be added after the rest of the bot is stable.

## WhatsApp Adapter Flow

Incoming webhook flow:

```text
WhatsApp Cloud webhook
-> WhatsApp adapter verifies webhook token or request signature
-> Parser extracts supported text messages
-> Adapter maps WhatsApp message to internal message payload
-> Group, member, activity, and command services run
-> Core services return outgoing message payloads
-> WhatsApp send service sends or skips based on configuration
```

Send flow:

```text
OutgoingMessagePayload
-> WhatsApp adapter chooses individual or group recipient
-> Safety filter validates final text
-> If WHATSAPP_ENABLED=false, return skipped result
-> If config is missing, return structured error
-> If enabled and configured, call official Graph API /messages endpoint
```

The adapter owns platform-specific details such as webhook verification, signature checking, message parsing, recipient mapping, and Cloud API request formatting. The core bot owns clan behavior: commands, reminders, inactivity, reports, generated messages, and safety policy.

`WHATSAPP_GROUPS_ENABLED` defaults to `false`. Individual chat testing can work first, while group delivery stays behind explicit configuration and future official group metadata handling.
