# Test Infrastructure Audit

## Root Cause of Previous `ENOTFOUND aws-0-ap-south-1.pooler.supabase.com` Failure

- **Cause:** Outbound DNS resolution and network access are blocked inside the Windows terminal sandbox (`BypassSandbox: false`).
- **Verification:** Running `npm.cmd run db:preflight:test` and `npm.cmd run test:integration` with `BypassSandbox: true` resolved `aws-0-ap-south-1.pooler.supabase.com` cleanly, connected to Supabase PostgreSQL, verified `nudge_test` schema & tables, and passed all integration tests.
- **Not a defect in:** `.env`, Supabase availability, or hostname configuration.

## Infrastructure Improvements Implemented

1. **Safe Preflight Check (`scripts/database/preflight-test-db.mjs`, `npm run db:preflight:test`):**
   - Validates `DATABASE_URL_TEST` presence, DNS resolution, DB connection (`SELECT current_database()`), `nudge_test` schema, all 7 required tables, write/read/cleanup, and `public` isolation without printing credentials.
2. **E2E Server Target Isolation (`src/lib/env/index.ts`, `src/lib/db/index.ts`):**
   - Added optional `NUDGE_DB_TARGET=nudge_test` env var so `next start` launched by Playwright `webServer` targets `nudge_test` exclusively and never writes to `public`.
3. **Playwright Configuration (`playwright.config.ts`):**
   - Configured `webServer` on `127.0.0.1:3100` with `NUDGE_DB_TARGET=nudge_test`, HTML + JUnit reporters (`Nudge_Test_Automation_Report/playwright-junit.xml`), `screenshot: "only-on-failure"`, and `trace: "retain-on-failure"`.
   - Added `npm run test:e2e:ui` and gated `npm run test:e2e` on `preflight-test-db.mjs`.
