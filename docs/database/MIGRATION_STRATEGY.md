# Migration Strategy — Nudge

1. **Migrations Only:** All schema changes must be generated as SQL migrations via `npm run db:generate` (`drizzle-kit generate`) and committed under `drizzle/migrations/`.
2. **Never Auto-Push in Shared Environments:** Do not use `drizzle-kit push` against shared, staging, or production databases.
3. **Apply Explicitly:** Apply migrations using `npm run db:migrate` against the target non-production or production database.
4. **Test Isolation:** Integration tests run against a dedicated test database (`DATABASE_URL_TEST`), never against `DATABASE_URL` or production.
5. **Review Before Applying:** Inspect generated SQL in `drizzle/migrations/` before running migrations to catch destructive column drops or data loss.
