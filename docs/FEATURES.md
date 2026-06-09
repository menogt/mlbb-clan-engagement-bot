# Features

This document describes the planned product features for MLBB Clan Engagement Bot.

The first version should stay focused, useful, and easy to build. Advanced features can be added later after the MVP is stable.

## Group Purpose

Admins can define what the group is for.

Example purpose:

```text
Keep the MLBB clan active, organize matches, remind members about tasks, track activity, and create funny clan moments.
```

Purpose tracking gives the bot context when generating messages, reports, reminders, and revival prompts.

Planned commands:

- `/setpurpose <purpose>`
- `/purpose`
- `/updatepurpose <new purpose>`

## Inactivity Detection

The bot checks whether the group has gone quiet.

Example rules:

- No messages for 6 hours: send a soft revival message.
- No messages for 24 hours: send a stronger funny roast.
- No messages for 3 days: trigger a clan revival message or event idea.

Admins should be able to change inactivity thresholds later.

The inactivity checker should not send messages directly to WhatsApp. It should return a message payload that any adapter can deliver.

## Member Activity Tracking

The bot tracks useful activity signals for each member.

Tracked member data:

- Member ID
- Display name
- Role
- Join date
- Last active time
- Total messages
- Reminder completion count
- Missed reminder count
- Roast level
- Active or inactive status

This data powers reports, weekly awards, inactivity detection, and reminders.

## Activity Events

The system records group activity events for analytics and debugging.

Examples:

- Message sent
- Command used
- Reminder created
- Reminder completed
- Member mentioned
- Member became inactive
- Group became inactive
- Bot revival message sent

Activity events should be stored in a flexible way so future analytics can be added without redesigning the whole system.

## Reminders

Users and admins can create reminders for the group or for a specific member.

MVP reminder types:

- Group reminder
- Personal reminder
- One-time reminder

Future reminder types:

- Daily reminder
- Weekly reminder
- Custom recurring reminder

Reminder actions:

- Create a reminder
- List pending reminders
- Mark a reminder as completed
- Cancel a reminder
- Detect overdue reminders

Example:

```text
/remind group Custom match tonight at 9pm
```

Example response:

```text
Reminder created: Custom match tonight at 9 PM. Do not disappear like our marksman during team fights.
```

## AI Messages

The project should support AI-generated messages later, but the MVP should start with template-based messages.

AI generation use cases:

- Revival messages
- Reminder messages
- Weekly awards
- Light roasts
- Fake MLBB news
- Clan missions
- Group summaries

The AI module must be separate from the rest of the app. If AI is unavailable or disabled, the bot should fall back to safe templates.

Every generated message must pass through the safety filter before being sent.

## Roast Levels

Admins can choose how spicy the bot should be.

Roast levels:

- `0`: No roast
- `1`: Soft
- `2`: Normal
- `3`: Spicy but still safe

Roasts must target in-game behavior only, never real-life identity or sensitive topics.

Allowed roast examples:

- Missing retri
- Feeding in ranked
- Blaming roam
- Ignoring the map
- Being inactive in chat
- Recall spamming

## Weekly Awards

The bot can generate funny weekly awards based on activity and reminders.

Possible awards:

- Most Active Member
- Silent Ninja
- Lord Thief
- Worst Retri Timing
- Roam Diff Minister
- Recall Spammer
- Comeback Player
- Professional Delayer
- Map Awareness Missing

Awards should feel playful, not cruel.

## Reports

The bot can generate weekly clan reports.

Report sections may include:

- Most active member
- Most silent member
- Most tasks completed
- Most reminders missed
- Comeback member
- Inactive members
- Total group messages
- Reminder completion summary

Reports should be clear enough for admins and funny enough for clan members.

## Admin Settings

Admins should control how the bot behaves.

Settings:

- Group purpose
- Bot enabled or disabled
- Inactivity threshold
- Roast level
- Reminder style
- AI enabled or disabled
- Weekly report day and time
- Allowed command roles

Admin settings should be stored in the database, not hardcoded.

