# MLBB Clan Engagement Bot

An AI-powered community engagement bot for Mobile Legends: Bang Bang clan groups.

The goal is to help inactive clan chats feel alive again through reminders, activity tracking, safe MLBB-themed humor, weekly awards, and admin-controlled bot behavior.

## Problem Statement

Clan group chats often become inactive over time. Members stop talking, forget custom matches, miss tasks, ignore events, and the group slowly stops serving its purpose.

For a Mobile Legends clan, this hurts coordination, team identity, and the fun social energy that keeps members engaged.

## Solution

MLBB Clan Engagement Bot is designed as a sarcastic but safe clan assistant. It tracks group purpose, member activity, reminders, inactivity, and weekly participation patterns. When the group becomes quiet, it can send funny MLBB-style revival messages, remind members about tasks, and generate light gameplay roasts without attacking personal or sensitive topics.

The project is intentionally designed as a real software engineering portfolio project, not a quick chat script. The core bot logic will be separated from WhatsApp so it can be tested locally first, then connected to WhatsApp later through an adapter.

## MVP Features

- Group purpose management
- Member registration and tracking
- Group activity tracking
- Inactivity detection
- Template-based revival messages
- One-time personal and group reminders
- Reminder listing, completion, and cancellation
- Basic reports for active and inactive members
- Safe MLBB-themed roast levels
- Admin settings
- Test console messaging adapter
- Basic AI message generator placeholder with safety filtering
- Official WhatsApp Business Platform adapter with disabled-by-default sending
- Deployment and demo documentation

## Tech Stack

- Node.js
- TypeScript
- Express.js
- Prisma ORM
- SQLite for local development
- PostgreSQL-ready database design
- Modular service architecture
- Adapter-based messaging layer
- Unit-testable core logic

## Current Status

Phases 1 through 9 are implemented:

```text
Planning -> Backend Skeleton -> Activity Tracking -> Reminders -> Inactivity
-> Message Generation and Safety -> Reports -> WhatsApp Adapter -> Deployment Polish
```

The app builds, tests pass, local SQLite works, and the WhatsApp adapter is ready for safe configuration. Real WhatsApp sending remains off by default.

## Architecture Overview

The system will be built around a clean separation between bot logic and external messaging platforms.

```text
Messaging Adapter
-> Command Parser
-> Core Services
-> Database
-> Scheduler
-> Message Generator
-> Safety Filter
-> Messaging Adapter
```

The local test console adapter is used for development. The WhatsApp adapter uses the official WhatsApp Business Platform webhook and send API shape while keeping all command, reminder, activity, report, and safety logic in the core services.

## Why This Is A Good Portfolio Project

This project shows practical software engineering skills:

- Real-world problem framing
- Modular backend architecture
- Database design
- Scheduling and background jobs
- Command parsing
- Adapter pattern usage
- Safety-aware AI feature design
- Testable service logic
- Product thinking for community tools

It is small enough to build step by step, but large enough to demonstrate architecture, maintainability, and good engineering judgment.

## Future Plans

Future versions may add:

- Real WhatsApp production setup
- Real AI provider integration
- Recurring reminders
- Web dashboard
- Clan XP and achievement system
- Public SaaS version for gaming communities
- Discord and Telegram adapters
- Tournament organizer
- Rank and role profiles

## Local Setup

### Prerequisites

- Node.js 20 or newer
- npm

### Install Dependencies

```text
npm install
```

### Create Environment File

Copy the example environment file:

```text
copy .env.example .env
```

On macOS or Linux:

```text
cp .env.example .env
```

The default local database uses SQLite:

```text
DATABASE_URL="file:./dev.db"
```

For production, use PostgreSQL:

```text
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before switching Prisma providers for production.

### Generate Prisma Client

```text
npm run prisma:generate
```

### Run Initial Database Migration

```text
npm run prisma:migrate -- --name init
```

### Start Development Server

```text
npm run dev
```

The server runs on:

```text
http://localhost:3000
```

### Health Check

Open:

```text
http://localhost:3000/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "mlbb-clan-engagement-bot",
  "environment": "development",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

### Local Test Console

The local test console simulates incoming group messages without connecting to WhatsApp.

Create or update a local test group:

```text
POST http://localhost:3000/test/group
```

Example JSON body:

```json
{
  "groupExternalId": "test-whatsapp-group-1",
  "groupName": "MLBB Clan"
}
```

Simulate an incoming group message:

```text
POST http://localhost:3000/test/message
```

Example JSON body:

```json
{
  "groupExternalId": "test-whatsapp-group-1",
  "groupName": "MLBB Clan",
  "senderExternalId": "user-1",
  "senderName": "Meno",
  "message": "/register Meno",
  "timestamp": "2026-06-09T12:00:00.000Z"
}
```

Set the group purpose:

```json
{
  "groupExternalId": "test-whatsapp-group-1",
  "groupName": "MLBB Clan",
  "senderExternalId": "user-1",
  "senderName": "Meno",
  "message": "/setpurpose Keep the clan active with MLBB matches, reminders, and funny roasts"
}
```

Check the group purpose:

```json
{
  "groupExternalId": "test-whatsapp-group-1",
  "groupName": "MLBB Clan",
  "senderExternalId": "user-1",
  "senderName": "Meno",
  "message": "/purpose"
}
```

After creating a group, use the returned internal `group.id` for these endpoints:

```text
GET http://localhost:3000/test/groups/<groupId>/members
GET http://localhost:3000/test/groups/<groupId>/activity
GET http://localhost:3000/test/groups/<groupId>/active
GET http://localhost:3000/test/groups/<groupId>/inactive
```

Phase 3 command support:

- `/setpurpose <purpose>`
- `/purpose`
- `/register <displayName>`
- `/members`
- `/active`
- `/inactive`

For now, inactive means a member has not sent a message in the last 24 hours.

### WhatsApp Adapter

Phase 8 adds the WhatsApp adapter boundary without enabling real delivery by default.

Routes:

```text
GET  http://localhost:3000/webhooks/whatsapp
POST http://localhost:3000/webhooks/whatsapp
GET  http://localhost:3000/webhooks/whatsapp/status
```

Webhook verification uses `hub.mode`, `hub.verify_token`, and `hub.challenge`. If the token matches `WHATSAPP_VERIFY_TOKEN`, the route returns the challenge string. If it does not match, it returns `403`.

Status check:

```text
curl http://localhost:3000/webhooks/whatsapp/status
```

Default local response:

```json
{
  "whatsappEnabled": false,
  "groupsEnabled": false,
  "configured": false,
  "apiVersion": "v20.0"
}
```

WhatsApp environment values:

```text
WHATSAPP_ENABLED=false
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=
WHATSAPP_API_VERSION=v20.0
WHATSAPP_GROUPS_ENABLED=false
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_DEFAULT_TEST_RECIPIENT=
```

Sending is disabled unless `WHATSAPP_ENABLED=true`. When disabled, send attempts return a structured skipped result instead of calling the real API:

```json
{
  "status": "skipped",
  "reason": "WhatsApp sending disabled."
}
```

Group sending is separately guarded by `WHATSAPP_GROUPS_ENABLED=false`. The adapter currently supports individual chat testing and keeps group mapping behind explicit configuration until official group metadata is finalized.

### Curl Examples

Register a member:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/register Meno\"}"
```

Set group purpose:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/setpurpose Keep the clan active with MLBB matches, reminders, and funny roasts\"}"
```

List members:

```text
curl http://localhost:3000/test/groups/<groupId>/members
```

Check active members:

```text
curl http://localhost:3000/test/groups/<groupId>/active
```

Check inactive members:

```text
curl http://localhost:3000/test/groups/<groupId>/inactive
```

### Reminder Examples

Create a group reminder:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/remind group Custom match at 2026-06-10 21:00\"}"
```

Create a personal reminder:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/remind @Kasun Send rank screenshot tomorrow 7pm\"}"
```

List pending tasks through the bot:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/tasks\"}"
```

List all group tasks through the local test API:

```text
curl http://localhost:3000/test/groups/<groupId>/tasks
```

Mark a task done:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/done <taskId>\"}"
```

Cancel a task:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/cancel <taskId>\"}"
```

Manually check due reminders:

```text
curl -X POST http://localhost:3000/test/reminders/check-due -H "Content-Type: application/json" -d "{\"groupId\":\"<groupId>\",\"now\":\"2026-06-10T21:00:00.000Z\",\"markAsHandled\":true}"
```

Accepted reminder date formats in Phase 4:

- `2026-06-10 21:00`
- ISO date strings such as `2026-06-10T21:00:00.000Z`
- `tonight 9pm`
- `tomorrow 7pm`

Phase 4 supports one-time reminders only. Recurring reminders, AI-generated reminder text, and real WhatsApp delivery are later phases.

### Inactivity And Revival Examples

Check inactivity for one group by external test group ID:

```text
curl -X POST http://localhost:3000/test/inactivity/check -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"now\":\"2026-06-10T12:00:00.000Z\"}"
```

Check all groups and return revival payloads:

```text
curl -X POST http://localhost:3000/test/inactivity/check-all -H "Content-Type: application/json" -d "{\"now\":\"2026-06-10T12:00:00.000Z\"}"
```

Check group activity status through the bot:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/activity\"}"
```

Manually generate a revival message:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/revive\"}"
```

Default Phase 5 inactivity levels:

- Less than 6 hours: `active`
- 6+ hours: `soft_inactive`
- 24+ hours: `medium_inactive`
- 72+ hours: `severe_inactive`

Revival messages use safe MLBB-themed templates only. Real WhatsApp delivery and AI-generated revival messages are later phases.

### AI Message Generator Examples

Phase 6 uses the template provider by default. It does not require a real AI API.

Generate a safe roast:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/roast @Kasun\"}"
```

Generate a clan mission:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/mission\"}"
```

Generate fake MLBB clan news:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/fakenews\"}"
```

Generate a hype message:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/hype\"}"
```

Test message safety:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/safetytest you are bad at retri\"}"
```

Generate directly through the local AI test endpoint:

```text
curl -X POST http://localhost:3000/test/ai/generate -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"category\":\"roast\",\"targetMemberName\":\"Kasun\",\"roastLevel\":2,\"context\":\"missed retri\"}"
```

AI defaults:

```text
AI_ENABLED=false
AI_PROVIDER=template
```

Real OpenAI, Gemini, or Claude integration is intentionally left for a later phase.

### Reports And Weekly Awards Examples

Generate a weekly report through the bot:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/weeklyreport\"}"
```

Generate weekly awards through the bot:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/awards\"}"
```

Check short stats:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/stats\"}"
```

Check the activity leaderboard:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/leaderboard\"}"
```

Check silent members:

```text
curl -X POST http://localhost:3000/test/message -H "Content-Type: application/json" -d "{\"groupExternalId\":\"test-whatsapp-group-1\",\"groupName\":\"MLBB Clan\",\"senderExternalId\":\"user-1\",\"senderName\":\"Meno\",\"message\":\"/silent\"}"
```

Direct local report endpoints:

```text
curl http://localhost:3000/test/groups/<groupId>/report/weekly
curl http://localhost:3000/test/groups/<groupId>/awards
curl http://localhost:3000/test/groups/<groupId>/stats
curl http://localhost:3000/test/groups/<groupId>/leaderboard
curl http://localhost:3000/test/groups/<groupId>/silent
```

Phase 7 reports are generated on demand for the MVP. Persistent report history can be added later if the bot needs a dashboard or archived weekly summaries.

### Deployment And Demo Docs

Phase 9 added portfolio-ready documentation:

```text
docs/DEPLOYMENT.md
docs/DEMO_GUIDE.md
docs/PORTFOLIO_CASE_STUDY.md
```

Use the demo guide for local walkthroughs, and the deployment guide for Render, Railway, VPS, Docker, PostgreSQL, and WhatsApp webhook setup notes.

### Safety Rules

The bot is designed for MLBB-themed clan humor, not personal attacks. Generated messages pass through the safety filter before being sent through adapters. The filter blocks sensitive personal topics and falls back to a safe message when needed.

Safe defaults:

```text
AI_ENABLED=false
AI_PROVIDER=template
WHATSAPP_ENABLED=false
WHATSAPP_GROUPS_ENABLED=false
```

### Useful Scripts

```text
npm install
npm run build
npm start
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:studio
npm test
npm run dev
```

## License

License to be decided.
