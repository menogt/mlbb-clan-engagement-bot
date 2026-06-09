# MLBB Clan Engagement Bot

## Problem

Mobile Legends clan group chats often become inactive. Members forget custom matches, miss tasks, ignore reminders, and slowly stop engaging with the group.

For a gaming community, this hurts coordination, retention, and the social energy that keeps people returning.

## Solution

MLBB Clan Engagement Bot is a backend for a safe, sarcastic clan assistant. It tracks members, group activity, reminders, inactivity, reports, and weekly awards. The bot can be tested locally through a test console adapter and later connected to WhatsApp through an official WhatsApp Business Platform adapter.

## Key Features

- Group purpose management
- Member registration and activity tracking
- Reminder creation, listing, completion, and cancellation
- Inactivity detection and revival messages
- Template-based AI-style message generation
- Safety filter for generated messages
- Weekly reports and awards
- WhatsApp adapter with disabled-by-default sending
- Local test console adapter for development

## Tech Stack

- Node.js
- TypeScript
- Express.js
- Prisma ORM
- SQLite for local development
- PostgreSQL-ready deployment documentation
- Vitest
- Adapter-based architecture

## Architecture

The project separates core bot logic from messaging platforms.

```text
Messaging Adapter
-> Internal Message Payload
-> Command Service
-> Core Services
-> Prisma Database
-> Safety Filter
-> Outgoing Message Payload
-> Messaging Adapter
```

This means reminders, reports, safety rules, and commands can be tested without connecting to WhatsApp.

## What I Learned

- How to design a backend in small, working phases.
- How to keep platform-specific integrations separate from core logic.
- How to use Prisma models for real application state.
- How to test services without relying on external APIs.
- How to add safety rules around generated social messages.

## Challenges

- Designing WhatsApp integration without depending on unofficial WhatsApp Web automation.
- Keeping the local development flow simple while preparing for production deployment.
- Building useful bot behavior without adding too much complexity too early.
- Making generated humor safe enough for a real group setting.

## Future Improvements

- Complete real WhatsApp production setup.
- Add real AI provider support behind the existing provider interface.
- Add recurring reminders.
- Build a web dashboard for admins.
- Add a clan XP and achievement system.
- Add Discord and Telegram adapters.
- Package the project as a SaaS-style community bot.

## Why This Project Matters

This project is more than a chat script. It demonstrates backend architecture, database design, testing, adapter-based integration, safety-aware AI design, and product thinking around a real community problem.
