# Stride — fitness coaching app

Stride is an online coaching product: a coach sells programmes, clients follow them in a React Native mobile app, and the coach manages everyone from a web dashboard.

**Client app (React Native / Expo):** onboarding quiz that picks a programme, Today screen with week strip and streak, programme calendar with reschedule, a full-screen workout player (set logging, rest timer, haptics, movement demos, exercise swaps), automatic personal-record detection, progress charts, nutrition targets and meal log, chat with the coach, weekly check-ins with photos, video form checks, plans and local reminders.

**Coach dashboard (Next.js, `/coach`):** overview with clients who need attention, client list and detail pages, check-in inbox with reply templates, form-check review with timestamp notes, messages, a drag-and-drop programme builder and plan pricing.

## Stack

| Layer | Choice |
|---|---|
| Mobile | Expo SDK 58, Expo Router, TypeScript, react-native-svg — builds for iOS, Android and web |
| Web + API | Next.js 16 (App Router) route handlers on Vercel |
| Database | Postgres (Neon) with Drizzle ORM |
| Auth | Better Auth — email + password, bearer tokens for the app, cookies for the dashboard |
| Media | Vercel Blob, direct uploads with short-lived tokens |
| Shared | `packages/shared`: types, exercise library, programme templates, rule engine, progression logic |

```
apps/
  mobile/   Expo app (client)
  web/      Next.js app: REST API, landing page, serves the Expo web build at /app
packages/
  shared/   code used by both
```

## Run locally

Requirements: Node 20+, pnpm 10, a Postgres database.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env      # fill in DATABASE_URL and BETTER_AUTH_SECRET
pnpm setup:local                             # create tables + seed data
pnpm dev:web                                 # API on http://localhost:3000
EXPO_PUBLIC_API_URL=http://localhost:3000 pnpm dev:mobile   # Expo dev server
```

Sample accounts after seeding:

| Role | Email | Password |
|---|---|---|
| Client | sara.malik@mail.com | StrideClient24 |
| Coach | ryan@strideperformance.co | StrideCoach24 |

## Deploy (Vercel)

One Vercel project with **Root Directory = `apps/web`**. `apps/web/vercel.json` builds the Expo web app, copies it to `/app`, creates the tables, seeds an empty database and builds Next.js.

Environment variables: `DATABASE_URL` (added by the Neon integration), `BLOB_READ_WRITE_TOKEN` (added by the Blob store), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CRON_SECRET`. A daily cron (`/api/cron/reset`) restores the sample data and clears uploads. Bump `SEED_VERSION` in `apps/web/src/db/seed.ts` to reload sample data on the next deploy.

## How the programme engine works

- `recommendProgramme()` maps goal, experience, equipment and days per week to one of seven programme templates and returns the reasons shown to the user.
- `prescriptionForWeek()` adds about 2.5% load per week, uses weeks 4 and 8 as lighter deload weeks, and adds reps or seconds to bodyweight and timed work.
- Logged sets are compared with every previous set for that exercise by estimated one-rep max (Epley) to detect personal records.
