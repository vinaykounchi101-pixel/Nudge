# Nudge — Repository Session Memory

**Last Updated:** 2026-12-16

## Environment & Tooling Notes (Windows)
- PowerShell execution policy blocks `npm.ps1` / `npx.ps1`; always invoke `npm.cmd` and `npx.cmd`.
- Node.js `v24.19.0`, npm `11.17.0` installed.
- `.env` is used locally (git-ignored); `.env.local` does not exist. Never read, print, or commit `.env*` files.
- `drizzle.config.ts` points to `["./src/lib/db/schema/tasks.ts", "./src/lib/db/schema/agent.ts"]` while `nudgeTest*` schema definitions live in `src/lib/db/schema/nudge-test.ts` so `db:generate` emits clean `public`-only migrations and `db:migrate:test` qualifies them for `nudge_test`.
- Playwright Chromium (`chromium-1259`) is installed locally for E2E tests (`tests/e2e/tasks.spec.ts`, `tests/e2e/agent.spec.ts`).

## Standing Rules & Conventions
- Follow all 9 user mandatory rules in `AGENTS.md` (`"Roger That"` / `"Over n Out"`, `"hi"` / `"bye"` → `"Signing off"`, never touch `.env`, never hardcode).
- ESLint `no-restricted-imports` in `src/agent/tools/*` blocks even type-only imports from `@/lib/db/*`; use structural interfaces in tool helpers.
- `src/lib/env/index.ts` normalizes empty-string optional AI env vars (`AI_MODEL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GEMINI_API_KEY`) to `undefined` so leaving an unused key blank in `.env` does not fail startup.
- Google AI Studio deprecated `gemini-2.5-flash` for new users (HTTP 404); live smoke tests pass with `AI_MODEL=gemini-3.5-flash-lite` (run via `node --env-file-if-exists=.env --env-file-if-exists=.env.local ./node_modules/vitest/vitest.mjs run tests/live`).
- In E2E tests for `AgentToggleControl`, wait for `toBeEnabled()` before reading `aria-checked` so initial query loading state does not race with the persisted value.

## Current Project State (2026-12-16)
- **Phase 0:** Closed & pushed (`26834a3`).
- **Phase 1 (1A + 1B):** Complete & committed (`f5c770b`).
- **Phase 2 (Complete Agentic AI Implementation + Live Gemini Smoke Test):** **100% Complete**, verified with `lint`, `typecheck`, `test` (16 files / 50 tests), `test:evals` (32 cases), `test:integration` (4 files / 6 tests against `nudge_test`), `tests/live` (3 tests against `gemini:gemini-3.5-flash-lite` + `nudge_test`), Playwright E2E (2 tests), and `build`. `.env.example` `OBS-01` resolved.
- **Next:** Awaiting explicit Product Owner approval to close Phase 2 and authorize Phase 3.
