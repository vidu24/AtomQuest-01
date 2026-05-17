# AtomQuest Goal Tracking Portal

Enterprise performance management / OKR portal for hackathon and demo use.

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4 + shadcn/ui
- Prisma ORM + PostgreSQL
- Auth.js (NextAuth v5) + optional Azure AD
- Zustand · Recharts · Vitest

## Getting started

```bash
cd goal-tracking-portal
cp .env.example .env
# Set DATABASE_URL, DIRECT_DATABASE_URL, AUTH_SECRET

npm install
npm run db:generate
npm run db:push    # or db:migrate
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

| Role     | Email                    | Password     |
|----------|--------------------------|--------------|
| Employee | employee@atomquest.local | `Demo@12345` |
| Manager  | manager@atomquest.local  | `Demo@12345` |
| Admin    | admin@atomquest.local    | `Demo@12345` |

## Implemented phases

| Phase | Module |
|-------|--------|
| 0 | Architecture, layouts, RBAC middleware, dark/light mode |
| 1 | Prisma schema, seed, NextAuth, demo users |
| 2 | Employee goal sheets (8 goals, weightage rules, draft/submit) |
| 3 | Manager approval (inline edit, approve/reject/revision, locking, timeline) |
| 4 | Shared goals (bulk assign, cascading updates, weightage-only edits) |
| 5 | Quarterly check-ins (Q1–Q4, goal status, planned vs actual, history timeline) |
| 6 | Progress engine (`calculateProgress`) + Vitest unit tests |
| 7 | Reporting & analytics (Recharts, CSV/Excel export, QoQ, heatmaps) |
| 8 | Audit & governance (immutable logs, filters, change history modal) |
| 9 | Email, Teams, escalation cron, check-in reminders, Azure AD prep (feature flags) |

## Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run lint         # ESLint
npm run test         # Progress engine unit tests
npm run db:seed      # Seed demo data
```

## Enterprise feature flags

See `.env.example` for `ENABLE_EMAIL_NOTIFICATIONS`, `ENABLE_TEAMS_WEBHOOKS`, `ENABLE_AZURE_AD`, SMTP, Teams webhook, and `CRON_SECRET`.

Cron endpoint: `GET /api/cron/jobs` with `Authorization: Bearer <CRON_SECRET>` (required in production).

## End-to-end demo flow

1. **Employee** — create/submit goal sheet → **Quarterly check-ins** (Q1–Q4)
2. **Manager** — approve goals → review check-ins with comments
3. **Admin** — reports, audit logs, shared goals, user/cycle management
