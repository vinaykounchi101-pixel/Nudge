# Database Design — Nudge

## Engine & ORM

- **Database:** PostgreSQL 13+ (hosted on Supabase for non-production development and production, in separate projects)
- **ORM:** Drizzle ORM (`drizzle-orm`) with `postgres` driver
- **Migrations:** `drizzle-kit` generating SQL migrations under `drizzle/migrations/`

## Environment Isolation (Reconciling `O-01`)

- Local development runs the Next.js application locally and connects to a **dedicated non-production Supabase PostgreSQL database** (or local test database for isolated integration runs).
- Production uses a separate Supabase project/database.
- Development, test, and production databases must never be shared.
- Pooled connection strings should be used for serverless runtime; direct connection strings are used for `drizzle-kit` migrations where required by Supabase.

## Schema Organization Strategy

- Schemas live under `src/lib/db/schema/` (exported through `src/lib/db/schema/index.ts`).
- Primary keys use `uuid` (`gen_random_uuid()`).
- Timestamps use `timestamptz` stored in UTC and formatted in `APP_TIMEZONE` on display.
- Every user-owned table includes `user_id` (`text` initially, mapped to `getCurrentUserId()` until auth is enabled).

> **Initialization Scope:** No domain tables or migrations are created during initialization. Domain schemas (`tasks`, `conversations`, `messages`, `pending_actions`, `tool_call_logs`) will be added phase-by-phase per `docs/PHASES.md`.
