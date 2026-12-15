# Nudge — Technical Reference

**Last Updated:** 2026-12-16  
**Framework:** Next.js `15.5.29` (App Router) + React `19.3.1` + TypeScript `5.9.3` (strict, `noUncheckedIndexedAccess`)  
**Styling:** Tailwind CSS `4.3.5` + shadcn/ui (`components.json`)

## Architecture & Layer Boundaries
Enforced via `eslint.config.mjs` (`no-restricted-imports`):
- `src/app/api/*` → `src/server/services/*` → `src/server/repositories/*` → `src/lib/db/*` (only `/api/health` is exempt to call `checkDatabaseHealth()`).
- `src/agent/tools/*` → `src/server/services/*` only (never repositories or `db`).
- `src/components/*` & `src/features/*` → `/api/*` only.

## Database & Schema Isolation (Supabase PostgreSQL 17.12, Port 6543)
- **Driver / ORM:** `postgres` `3.4.11` (`prepare: false`, `ssl: "require"` for non-local hosts) + `drizzle-orm` `0.44.7` + `drizzle-kit` `0.31.11`.
- **Schema Isolation:** Single non-production Supabase PostgreSQL database with explicit Drizzle schema qualification in `src/lib/db/schema/tasks.ts`:
  - `public.tasks` + `public.task_priority` + `drizzle.__drizzle_migrations` (`npm run db:migrate`, `DATABASE_URL`).
  - `nudge_test.tasks` + `nudge_test.task_priority` + `nudge_test.__drizzle_migrations` (`npm run db:migrate:test` via `scripts/database/migrate-test-schema.mjs`, `DATABASE_URL_TEST`).
- **Safety:** Integration tests (`tests/integration/database-health.test.ts`) use `createTestDbClient()` (`nudge_test` only), clean up only test-owned rows, and never touch `public`.

## Verified Quality Gates (2026-12-16)
- `npm.cmd run lint`, `npm.cmd run format:check`, `npm.cmd run typecheck`: **PASS**
- `npm.cmd run test`: **PASS** (6 files, 11 tests)
- `npm.cmd run test:integration`: **PASS** (1 file, 1 test against `nudge_test`)
- `npm.cmd run build`: **PASS**
- `GET /api/health`: **PASS** (`{"status":"ok","app":"Nudge","database":{"configured":true,"connected":true}}`)
