# MVP Scope

The MVP should prove the core idea without overbuilding.

The first version should work locally, be easy to test, and avoid depending on WhatsApp integration.

## MVP Includes

### Local Backend

The MVP includes a local Node.js backend written in TypeScript.

It should expose enough structure to run commands, test services, and later connect adapters.

### SQLite Database

The MVP uses SQLite through Prisma ORM.

The database should store:

- Groups
- Members
- Activity events
- Reminders
- Bot settings
- Generated message logs

### Test Console Adapter

The MVP includes a test console adapter for local development.

This allows the bot to be tested without WhatsApp.

The adapter should simulate:

- Incoming group messages
- Incoming commands
- Outgoing bot responses

### Group Purpose

Admins can set, view, and update the group purpose.

Commands:

- `/setpurpose`
- `/purpose`
- `/updatepurpose`

### Member Tracking

The MVP tracks basic member data.

Included:

- Display name
- Role
- Join date
- Last active time
- Total message count
- Active or inactive status

### Activity Tracking

The MVP records important events.

Included:

- Message sent
- Command used
- Reminder created
- Reminder completed
- Reminder cancelled
- Group became inactive
- Bot revival message sent

### One-Time Reminders

The MVP supports one-time reminders only.

Included:

- Group reminders
- Personal reminders
- Pending reminder list
- Completion
- Cancellation
- Due reminder checks

Commands:

- `/remind`
- `/tasks`
- `/done`
- `/cancel`

### Inactivity Detection

The MVP detects when a group is inactive.

Default local rules:

- Soft revival after 6 hours
- Stronger revival after 24 hours
- Revival event after 3 days

These values should be configurable through settings later.

### Template-Based Funny Messages

The MVP uses safe templates instead of live AI generation.

Template categories:

- Reminder confirmations
- Due reminders
- Inactivity revival messages
- Light roasts
- Clan missions

### Basic AI Module Placeholder

The MVP includes an AI module interface or placeholder, but does not need to call a real AI API yet.

The system should be designed so an AI provider can be added later.

### Basic Safety Filter

The MVP includes a basic safety filter.

It should:

- Block banned topics.
- Allow gameplay-focused jokes.
- Return safe fallback messages.
- Be used before messages are sent.

## MVP Does Not Include

The following are intentionally out of scope for the first version:

- Full WhatsApp production integration
- Recurring reminders
- Payment system
- Public SaaS dashboard
- Mobile app
- Complex AI memory
- Real MLBB API integration
- Tournament bracket system
- Rank verification
- Multi-clan public hosting
- Advanced analytics dashboard
- Voice messages
- Image generation

## MVP Success Criteria

The MVP is successful when:

- A group can be created locally.
- Members can be registered and tracked.
- Group purpose can be managed.
- Messages update activity status.
- Reminders can be created, listed, completed, and cancelled.
- Scheduler can find due reminders.
- Inactivity checks can generate revival messages.
- Safety filter blocks unsafe messages.
- The core logic works without WhatsApp.

## Guiding Principle

Build the smallest version that proves the product idea and architecture.

Do not add WhatsApp until the core bot is already useful through the test console adapter.

