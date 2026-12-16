# Nudge — Technical Reference

**Last Updated:** 2026-12-16  
**Framework:** Next.js `15.5.29` (App Router) + React `19.3.1` + TypeScript `5.9.3` (strict, `noUncheckedIndexedAccess`)  
**Styling:** Tailwind CSS `4.3.5` + shadcn/ui (`components.json`)

## Architecture & Layer Boundaries
Enforced via `eslint.config.mjs` (`no-restricted-imports`):
- `src/app/api/*` → `src/server/services/*` → `src/server/repositories/*` → `src/lib/db/*` (only `/api/health` is exempt to call `checkDatabaseHealth()`).
- `src/agent/tools/*` → `src/server/services/*` only (never repositories or `db`).
- `src/components/*` & `src/features/*` → `/api/*` only.

## Classic TODO Backend (Phase 1A)
- **Validation (`src/validation/task.schema.ts`):** `createTaskSchema`, `updateTaskSchema` (rejects empty patch, supports `completed: false` reopen and `dueDate: null` clear), `listTasksQuerySchema` (`status`, `priority`, `dueBefore`, `dueAfter`, `q`, `sortBy`, `sortOrder`, `limit`), `taskIdParamSchema`.
- **Repository (`src/server/repositories/task.repository.ts`):** `TaskRepository` implementing `TaskRepositoryContract`, scoping all queries by `userId`, escaping `LIKE` wildcards in `q`, and targeting `nudge_test` in `NODE_ENV === "test"` via `getActiveDb()`.
- **Service (`src/server/services/task.service.ts`):** `TaskService` (`create`, `list`, `getById`, `update`, `delete`, `complete`, `reopen`, `getPending`) with `NotFoundError` and idempotent `complete`/`reopen`.
- **API Routes (`docs/API.md`):** `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/[id]`, `POST /api/tasks/[id]/complete` wrapped in `handleRoute()`.

## Classic TODO Frontend UI (Phase 1B)
- **State & Fetching:** `@tanstack/react-query` configured in `src/providers/query-provider.tsx` and mounted in `src/app/layout.tsx`; hooks in `src/features/tasks/hooks/use-tasks.ts` calling `/api/tasks*` via `src/features/tasks/utils/task-api.ts`.
- **UI Primitives (`src/components/ui/`):** `Button`, `Input`, `Badge`, `Dialog` (Escape key + backdrop click + ARIA modal attributes).
- **Task Feature (`src/features/tasks/`):** `TasksWorkspace` (mounted in `src/app/page.tsx`), `TaskFilters` (status, priority, search `q`, sortBy, sortOrder), `TaskList` (loading skeleton, error+retry, empty state), `TaskItem` (overdue highlight via `isTaskOverdue()`, complete/reopen checkbox, edit/delete actions), `TaskForm` (create/edit dialog), `DeleteTaskDialog` (explicit confirmation).

## Database & Schema Isolation (Supabase PostgreSQL 17.12, Port 6543)
- **Driver / ORM:** `postgres` `3.4.11` (`prepare: false`, `ssl: "require"` for non-local hosts) + `drizzle-orm` `0.44.7` + `drizzle-kit` `0.31.11`.
- **Schema Isolation:** Single non-production Supabase PostgreSQL database with explicit Drizzle schema qualification in `src/lib/db/schema/tasks.ts`:
  - `public.tasks` + `public.task_priority` + `drizzle.__drizzle_migrations` (`npm.cmd run db:migrate`, `DATABASE_URL`).
  - `nudge_test.tasks` + `nudge_test.task_priority` + `nudge_test.__drizzle_migrations` (`npm.cmd run db:migrate:test` via generalized `scripts/database/migrate-test-schema.mjs`, `DATABASE_URL_TEST`).
- **Safety:** `getActiveDb()` routes `NODE_ENV === "test"` to `nudge_test`. Integration tests clean up only test-owned rows and assert `public.tasks` has 0 matching rows.

## Verified Quality Gates (2026-12-16)
- `npm.cmd run lint`, `npm.cmd run format:check`, `npm.cmd run typecheck`: **PASS**
- `npm.cmd run test`: **PASS** (10 files, 27 tests, including 5 UI component tests)
- `npm.cmd run test:integration`: **PASS** (3 files, 3 tests against `nudge_test`)
- `npx.cmd playwright test tests/e2e/tasks.spec.ts`: **PASS** (1 Chromium E2E test at 360px width)
- `npm.cmd run build`: **PASS**
