# Commands

This document defines the initial command list for MLBB Clan Engagement Bot.

Commands should be easy to remember and safe by default. Admin-only commands must check permissions before changing group settings.

## Command Summary

| Command | Access | Purpose |
| --- | --- | --- |
| `/help` | Everyone | Show available commands |
| `/setpurpose` | Admin | Set the group purpose |
| `/purpose` | Everyone | Show the current group purpose |
| `/updatepurpose` | Admin | Update the group purpose |
| `/register` | Everyone | Register or update member profile |
| `/members` | Admin | List known members |
| `/active` | Everyone | Show active members |
| `/inactive` | Everyone | Show inactive members |
| `/remind` | Everyone | Create a reminder |
| `/tasks` | Everyone | List pending reminders |
| `/done` | Everyone | Mark a reminder as completed |
| `/cancel` | Creator or Admin | Cancel a reminder |
| `/mission` | Everyone | Generate a clan mission |
| `/roast` | Everyone | Generate a safe MLBB-style roast |
| `/settings` | Admin | View or update bot settings |
| `/weeklyreport` | Admin | Generate a weekly report |

## General Commands

### `/help`

Syntax:

```text
/help
```

Example response:

```text
Commands ready. Use /remind, /tasks, /active, /inactive, /mission, or /purpose. Admins can use /settings and /weeklyreport.
```

### `/purpose`

Syntax:

```text
/purpose
```

Example response:

```text
Group purpose: Keep the MLBB clan active, organize matches, remind members, and create funny clan moments.
```

### `/register`

Syntax:

```text
/register
```

Optional future syntax:

```text
/register <display name>
```

Example response:

```text
Registered. You are now officially tracked by the clan assistant. No more hiding in the bush.
```

### `/active`

Syntax:

```text
/active
```

Example response:

```text
Most active members this week:
1. Kai - 82 messages
2. Riven - 51 messages
3. Nox - 34 messages
```

### `/inactive`

Syntax:

```text
/inactive
```

Example response:

```text
Inactive members: Zane, Mira, Dex. Last seen somewhere between draft pick and defeat screen.
```

## Reminder Commands

### `/remind`

Create a group or personal reminder.

Syntax:

```text
/remind group <task> at <date/time>
/remind @member <task> at <date/time>
```

Examples:

```text
/remind group Custom match tonight at 9pm
/remind @Kai submit squad lineup tomorrow at 6pm
```

Example response:

```text
Reminder created: Custom match tonight at 9 PM. Do not disappear like our marksman during team fights.
```

Notes:

- MVP should support one-time reminders.
- Natural language dates can be supported later.
- The first implementation can use simple date parsing rules.

### `/tasks`

List pending reminders.

Syntax:

```text
/tasks
```

Optional future syntax:

```text
/tasks mine
/tasks group
```

Example response:

```text
Pending tasks:
1. #12 Custom match tonight - due 9 PM
2. #13 Submit squad lineup - due tomorrow 6 PM
```

### `/done`

Mark a reminder as completed.

Syntax:

```text
/done <taskId>
```

Example:

```text
/done 12
```

Example response:

```text
Task #12 completed. Finally, someone rotated on time.
```

### `/cancel`

Cancel a reminder.

Syntax:

```text
/cancel <taskId>
```

Example:

```text
/cancel 12
```

Example response:

```text
Task #12 cancelled. The plan has been sent back to the draft lobby.
```

Access:

- Reminder creator can cancel their own reminder.
- Admins can cancel any reminder.

## Fun Commands

### `/mission`

Generate a clan mission.

Syntax:

```text
/mission
```

Example response:

```text
Clan mission: Win one ranked match without blaming roam. Difficulty: Mythic.
```

### `/roast`

Generate a safe MLBB-style roast.

Syntax:

```text
/roast
/roast @member
```

Example response:

```text
Your map awareness has entered airplane mode.
```

Safety notes:

- The roast must target gameplay or group activity only.
- The roast must not target appearance, identity, family, religion, race, politics, income, education, disability, trauma, death, self-harm, or sexual topics.

## Admin Commands

### `/setpurpose`

Set the group purpose.

Syntax:

```text
/setpurpose <purpose>
```

Example:

```text
/setpurpose Keep the clan active, organize matches, and remind members about events.
```

Example response:

```text
Purpose saved. This group now has more direction than our solo queue draft.
```

### `/updatepurpose`

Update the group purpose.

Syntax:

```text
/updatepurpose <new purpose>
```

Example response:

```text
Purpose updated. New mission locked in.
```

### `/members`

List known members.

Syntax:

```text
/members
```

Example response:

```text
Known members: Kai, Riven, Nox, Mira, Zane.
```

### `/settings`

View or update bot settings.

Syntax:

```text
/settings
/settings roastlevel <0-3>
/settings bot <on|off>
/settings ai <on|off>
/settings inactivity <hours>
```

Examples:

```text
/settings roastlevel 2
/settings bot off
/settings ai off
/settings inactivity 6
```

Example response:

```text
Roast level set to 2. Spicy enough for gameplay, safe enough for humans.
```

### `/weeklyreport`

Generate a weekly clan report.

Syntax:

```text
/weeklyreport
```

Example response:

```text
Weekly Clan Report:
Most Active: Kai
Silent Ninja: Mira
Most Tasks Completed: Nox
Reminder Dodger: Zane
Clan activity rating: Needs more ganks.
```

## Permission Rules

Admin-only commands:

- `/setpurpose`
- `/updatepurpose`
- `/members`
- `/settings`
- `/weeklyreport`

Member commands:

- `/help`
- `/purpose`
- `/register`
- `/active`
- `/inactive`
- `/remind`
- `/tasks`
- `/done`
- `/cancel` for own reminders
- `/mission`
- `/roast`

## Command Parsing Notes

The command parser should:

- Trim extra whitespace.
- Treat command names as lowercase.
- Preserve reminder text as written by the user.
- Validate missing arguments.
- Return helpful error messages.
- Log command usage.
- Never crash on malformed input.

Example invalid command response:

```text
I could not understand that reminder. Try: /remind group Custom match tonight at 9pm
```

