# Deployment Guide

This project is safe to run locally without WhatsApp or AI credentials. Real WhatsApp sending and real AI providers are disabled by default.

## Local Setup

Install dependencies:

```text
npm install
```

Create a local environment file:

```text
copy .env.example .env
```

Generate the Prisma client:

```text
npm run prisma:generate
```

Run local SQLite migrations:

```text
npm run prisma:migrate -- --name init
```

Start the development server:

```text
npm run dev
```

Health check:

```text
GET http://localhost:3000/health
```

## Environment Variables

Safe defaults:

```text
NODE_ENV=development
PORT=3000
DATABASE_URL="file:./dev.db"
AI_ENABLED=false
AI_PROVIDER=template
AI_API_KEY=
AI_MODEL=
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

## Database Setup

Local development uses SQLite:

```text
DATABASE_URL="file:./dev.db"
```

Production should use PostgreSQL:

```text
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
```

The current Prisma schema uses the SQLite provider for local development. Before deploying to PostgreSQL, create a deployment branch or production schema variant that changes:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Then run:

```text
npm run prisma:generate
npx prisma migrate deploy
```

Keep SQLite as the default for local tests unless the test setup is updated for PostgreSQL.

## Production Build

Build:

```text
npm run build
```

Start:

```text
npm start
```

Production migration command:

```text
npx prisma migrate deploy
```

## WhatsApp Webhook

Webhook URL format:

```text
https://your-domain.com/webhooks/whatsapp
```

Verification endpoint:

```text
GET /webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=<token>&hub.challenge=<challenge>
```

Status endpoint:

```text
GET /webhooks/whatsapp/status
```

Keep these disabled until production credentials are ready:

```text
WHATSAPP_ENABLED=false
WHATSAPP_GROUPS_ENABLED=false
```

## Render

Typical settings:

```text
Build command: npm install && npm run prisma:generate && npm run build
Start command: npm start
```

Add environment variables in the Render dashboard. For PostgreSQL, use the database URL from the managed database service.

## Railway

Typical settings:

```text
Build command: npm install && npm run prisma:generate && npm run build
Start command: npm start
```

Add a PostgreSQL service, copy its connection string into `DATABASE_URL`, and run `npx prisma migrate deploy` during release setup.

## VPS

Typical flow:

```text
git pull
npm ci
npm run prisma:generate
npm run build
npx prisma migrate deploy
npm start
```

Use a process manager such as systemd or pm2, and put the app behind a reverse proxy with HTTPS.

## Docker

Docker is optional:

```text
docker build -t mlbb-clan-engagement-bot .
docker run --env-file .env.production -p 3000:3000 mlbb-clan-engagement-bot
```

## Troubleshooting

- If Prisma cannot connect, check `DATABASE_URL`.
- If webhook verification returns `403`, check `WHATSAPP_VERIFY_TOKEN`.
- If sending is skipped, check `WHATSAPP_ENABLED`.
- If group sending is skipped, check `WHATSAPP_GROUPS_ENABLED`.
- If AI output never uses an external model, check `AI_ENABLED` and `AI_PROVIDER`.
- If requests fail with large payloads, keep webhook bodies small or adjust the JSON limit deliberately.
