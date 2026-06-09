# Future Features

This document collects ideas for later versions after the MVP is stable.

These ideas should not distract from the first implementation.

## WhatsApp Integration

Add a WhatsApp adapter that connects the bot to real clan groups.

The adapter should:

- Receive WhatsApp messages.
- Convert messages into generic bot payloads.
- Send outgoing bot responses.
- Stay separate from core services.

## Discord Integration

Add a Discord adapter for gaming communities that use Discord servers.

Possible features:

- Channel-based reminders
- Role-based permissions
- Slash commands
- Weekly reports in a clan channel

## Telegram Integration

Add a Telegram adapter for groups that prefer Telegram.

Possible features:

- Bot commands
- Group reminders
- Admin settings
- Report messages

## Recurring Reminders

Support reminders that repeat.

Examples:

- Daily login reminder
- Weekly squad practice
- Monthly tournament planning
- Every Friday custom match

Recurring reminders should include clear cancellation and skip behavior.

## Web Dashboard

Build a dashboard for admins.

Possible screens:

- Group overview
- Member activity
- Reminder management
- Bot settings
- Weekly reports
- Safety logs

## Clan XP System

Add points for helpful activity.

Members could earn XP for:

- Sending messages
- Completing reminders
- Joining events
- Winning weekly awards
- Returning after inactivity

XP should reward engagement without encouraging spam.

## Member Profiles

Add richer member profiles.

Possible profile fields:

- Favorite role
- Main heroes
- Rank
- Timezone
- Preferred play time
- Activity streak
- Awards earned

## Rank Tracking

Track member rank manually or through future integrations.

Possible uses:

- Squad balancing
- Weekly rank progress
- Rank-up celebrations
- Friendly competition

## Tournament Organizer

Add tools for custom clan events.

Possible features:

- Team signup
- Match schedule
- Bracket generation
- Result reporting
- Winner announcements

## AI Fake News Generator

Generate fake MLBB-style clan news for fun.

Example:

```text
Breaking: Clan scientists confirm the marksman has discovered the minimap after 47 matches.
```

Safety rules still apply.

## Group Summary

Generate summaries of recent group activity.

Possible summaries:

- Daily recap
- Weekly recap
- Missed discussion summary
- Upcoming tasks summary

## Public SaaS Version

Turn the bot into a hosted product for gaming communities.

Possible SaaS features:

- Multi-clan support
- Admin dashboard
- Billing
- Team management
- Platform integrations
- Configurable bot personality

This should only be considered after the single-clan version is reliable.

