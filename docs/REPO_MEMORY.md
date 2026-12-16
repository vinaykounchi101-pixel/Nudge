# Nudge — Repository Session Memory

**Last Updated:** 2026-12-16

## Environment & Tooling Notes (Windows)
- PowerShell execution policy blocks `npm.ps1` / `npx.ps1`; always invoke `npm.cmd` and `npx.cmd`.
- Node.js `v24.19.0`, npm `11.17.0` installed.
- `.env` is used locally (git-ignored); `.env.local` does not exist. Never read, print, or commit `.env*` files.
- `package.json` uses `node --env-file-if-exists=.env --env-file-if-exists=.env.local` for `db:migrate`, `db:migrate:test`, and `test:integration`.
- Playwright Chromium (`chromium-1259`) is installed locally for E2E tests (`tests/e2e/tasks.spec.ts`).

## Standing Rules & Conventions
- Follow all 9 user mandatory rules in `AGENTS.md` (`"Roger That"` / `"Over n Out"`, `"hi"` / `"bye"` → `"Signing off"`, never touch `.env`, never hardcode).
- Backend-first development: complete approved backend scope and validation before frontend product UI.
- `DATABASE_URL` and `DATABASE_URL_TEST` share the same Supabase endpoint; isolation is enforced via explicit `pgSchema("nudge_test")` in Drizzle (`getActiveDb()` routes `NODE_ENV === "test"` to `nudge_test`), and `qualifySqlForTestSchema()` in `scripts/database/migrate-test-schema.mjs` is generalized for future tables/enums/indexes/FKs.

## Current Project State (2026-12-16)
- **Phase 0:** Closed & pushed (`26834a3`).
- **Phase 1 (1A Backend + 1B Classic TODO UI):** **100% Complete** (`FR-TASK-001`–`010` + `FR-UI-001`–`007`), verified with `lint`, `format:check`, `typecheck`, `test` (10 files, 27 tests), `test:integration` (3 files, 3 tests against `nudge_test`), `playwright test` (1 E2E test at `360x780`), and `build`.
- **Next:** Awaiting explicit Product Owner approval to start **Phase 2 — Model Integration** (and optional PO approval for `.env.example` `OBS-01`).
