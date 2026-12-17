# Database Test Safety Report

- **Production / `public` Protection:**
  - `scripts/database/preflight-test-db.mjs` requires `DATABASE_URL_TEST` and fails immediately if unset (no fallback to `DATABASE_URL` / `public`).
  - `getActiveDbSchemaTarget()` in `src/lib/db/index.ts` routes all Drizzle queries to `nudge_test` when `NUDGE_DB_TARGET=nudge_test` or `NODE_ENV=test`.
  - Both `preflight-test-db.mjs` and `database-health.test.ts` explicitly query `public.tasks` to assert `0` test rows leak into `public`.
- **Credential Safety:**
  - No `.env` files were read, printed, or committed.
  - Preflight and integration logs print only DNS status, database name (`postgres`), schema (`nudge_test`), and table counts.
- **Test Data Cleanup:**
  - Integration tests use per-test UUID-scoped `userId`s and delete created rows in `finally` blocks.
  - E2E specs use timestamp-prefixed titles and clean up via `DELETE /api/tasks/[id]` and `DELETE /api/conversations/[id]` in `afterEach`.
