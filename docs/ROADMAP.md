# Roadmap

This roadmap keeps the project realistic and buildable in phases.

Each phase should produce something working before moving to the next phase.

## Phase 1: Planning Documents And Project Setup

Status: Implemented

Goals:

- Create project documentation.
- Define MVP scope.
- Define architecture.
- Define database models.
- Define command list.
- Define safety rules.
- Create initial project skeleton after documentation is approved.

Deliverables:

- README
- Feature documentation
- Architecture documentation
- Database schema plan
- Command documentation
- Safety rules
- MVP scope
- Future feature list

## Phase 2: Backend Skeleton And Database

Status: Implemented

Goals:

- Create Node.js and TypeScript project.
- Add Express app structure.
- Add Prisma ORM.
- Add SQLite local database.
- Add environment variable loading.
- Add basic health endpoint.
- Add initial test setup.

Deliverables:

- `package.json`
- `tsconfig.json`
- `src/app.ts`
- `src/server.ts`
- `prisma/schema.prisma`
- `.env.example`
- Basic test command

## Phase 3: Group, Member, And Activity Tracking

Status: Implemented

Goals:

- Implement group service.
- Implement member service.
- Implement activity event service.
- Track messages and commands.
- Support member registration.
- Support group purpose commands.

Deliverables:

- Group purpose system
- Member registration
- Member activity updates
- Activity event recording
- Commands: `/setpurpose`, `/purpose`, `/updatepurpose`, `/register`, `/members`, `/active`, `/inactive`

## Phase 4: Reminder System

Status: Implemented

Goals:

- Implement reminder creation.
- Implement reminder listing.
- Implement completion and cancellation.
- Add due reminder lookup.
- Add simple date parsing for MVP.

Deliverables:

- Commands: `/remind`, `/tasks`, `/done`, `/cancel`
- Reminder service
- Reminder database model
- Unit tests for reminder behavior

## Phase 5: Inactivity Detection And Revival Messages

Status: Implemented

Goals:

- Add scheduler checks.
- Detect inactive groups.
- Detect inactive members.
- Generate template-based revival messages.
- Log bot revival events.

Deliverables:

- Inactivity service
- Scheduler running every minute in local development
- Revival message templates
- Admin-configurable inactivity threshold

## Phase 6: AI Message Generator And Safety Filter

Status: Implemented

Goals:

- Build message generator interface.
- Add template generator implementation.
- Add AI provider placeholder.
- Add safety filter.
- Add generated message logging.

Deliverables:

- Message generator module
- Safety filter module
- Template fallback system
- Commands: `/mission`, `/roast`
- Unit tests for blocked and allowed content

## Phase 7: Reports And Weekly Awards

Status: Implemented

Goals:

- Generate weekly activity reports.
- Generate safe weekly awards.
- Add report command.
- Store optional report history.

Deliverables:

- Weekly report service
- Weekly awards generator
- Command: `/weeklyreport`
- Report templates

## Phase 8: WhatsApp Adapter

Status: Implemented

Goals:

- Implemented: add WhatsApp adapter after core logic is stable.
- Implemented: convert WhatsApp text messages into generic incoming payloads.
- Implemented: convert outgoing payloads into WhatsApp Cloud API send requests.
- Implemented: keep WhatsApp code isolated from core bot logic.
- Implemented: keep real sending disabled by default.

Deliverables:

- WhatsApp adapter module
- Adapter configuration
- Webhook verification and signature helper
- Safe disabled send behavior
- Mocked send tests
- Connection documentation

## Phase 9: Deployment And Polish

Status: Implemented

Goals:

- Implemented: prepare deployment documentation.
- Implemented: document PostgreSQL production readiness.
- Implemented: improve startup logs, safe middleware, and graceful shutdown.
- Implemented: polish README and demo documentation.
- Implemented: add portfolio case study section.

Deliverables:

- PostgreSQL-ready deployment notes
- Production environment example
- Improved documentation
- Demo guide
- Portfolio case study
- Optional Dockerfile

## Future Phase: Real WhatsApp Production Setup

- Configure official WhatsApp Business Platform credentials.
- Verify production webhook URL.
- Run end-to-end tests with a real test recipient.
- Keep group sending behind explicit configuration.

## Future Phase: Real AI Provider Integration

- Add a real provider behind the existing AI provider interface.
- Keep template fallback behavior.
- Keep safety filtering as the final gate before sending.

## Future Phase: Recurring Reminders

- Add recurrence rules.
- Add reminder schedule previews.
- Add missed recurring reminder handling.

## Future Phase: Web Dashboard

- Add admin login.
- Add group settings UI.
- Add reports and activity views.

## Future Phase: Clan XP System

- Add points for activity, reminders, and events.
- Add achievements and streaks.
- Add weekly XP summaries.

## Future Phase: SaaS Version

- Add multi-tenant organization support.
- Add billing-ready account boundaries.
- Add onboarding and dashboard polish.

## Future Phase: Discord And Telegram Adapters

- Add additional messaging adapters.
- Reuse the existing core command and service layer.
