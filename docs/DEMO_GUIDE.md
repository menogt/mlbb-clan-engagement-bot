# Demo Guide

This guide shows how to demonstrate the bot without real WhatsApp credentials.

## Run Locally

```text
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run dev
```

## Health Check

Open:

```text
http://localhost:3000/health
```

Expected result:

```json
{
  "status": "ok",
  "service": "mlbb-clan-engagement-bot"
}
```

## Simulate Messages

Use:

```text
POST http://localhost:3000/test/message
```

Base JSON:

```json
{
  "groupExternalId": "test-whatsapp-group-1",
  "groupName": "MLBB Clan",
  "senderExternalId": "user-1",
  "senderName": "Meno",
  "message": "/register Meno"
}
```

## Demo Commands

Register:

```json
{ "message": "/register Meno" }
```

Set purpose:

```json
{ "message": "/setpurpose Keep the clan active with ranked matches and custom nights" }
```

Create reminder:

```json
{ "message": "/remind group Custom match at 2026-06-10 21:00" }
```

List tasks:

```json
{ "message": "/tasks" }
```

Generate mission:

```json
{ "message": "/mission" }
```

Generate roast:

```json
{ "message": "/roast @Meno missed retri" }
```

Weekly report:

```json
{ "message": "/weeklyreport" }
```

Leaderboard:

```json
{ "message": "/leaderboard" }
```

Revive:

```json
{ "message": "/revive" }
```

Keep the same base JSON and replace only the `message` field.

## WhatsApp Status

Open:

```text
http://localhost:3000/webhooks/whatsapp/status
```

Safe local default:

```json
{
  "whatsappEnabled": false,
  "groupsEnabled": false,
  "configured": false,
  "apiVersion": "v20.0"
}
```

## Webhook Verification

Set `WHATSAPP_VERIFY_TOKEN` in `.env`, then restart the server.

Example:

```text
GET http://localhost:3000/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=your-token&hub.challenge=demo-challenge
```

If the token matches, the response body is:

```text
demo-challenge
```

## Portfolio Video Talking Points

- Start with the problem: gaming clan chats become inactive and members miss tasks.
- Show the local test console adapter so the project works without WhatsApp credentials.
- Explain that WhatsApp is isolated behind an adapter.
- Demonstrate `/register`, `/remind`, `/mission`, `/weeklyreport`, and `/leaderboard`.
- Show `/webhooks/whatsapp/status` to prove real sending is safely disabled by default.
- Mention Prisma, TypeScript, Express, SQLite locally, and PostgreSQL readiness.
- Close with future improvements: real production WhatsApp setup, AI provider integration, dashboard, and Discord or Telegram adapters.
