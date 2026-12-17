# E2E Test Strategy

## Architecture

- **Browser Runner:** Playwright Chromium (`workers: 1`, `retries: 0` locally, `1` in CI).
- **Application Server:** Production Next.js build (`next start -p 3100`) launched automatically by `playwright.config.ts` `webServer` with `NUDGE_DB_TARGET=nudge_test`.
- **Database Isolation:** All `/api/tasks`, `/api/conversations`, `/api/agent/settings`, and `/api/health` requests execute against real PostgreSQL `nudge_test`.
- **Deterministic AI Boundary:** `/api/chat` is intercepted in `agentic-sync.spec.ts` with deterministic AI SDK v1 SSE streams that invoke real `/api/tasks` endpoints on `nudge_test` so Classic ↔ Agentic synchronization and `page.reload()` persistence are verified against real DB state.
- **Cleanup & Failure Artifacts:** Every new spec cleans up its prefixed tasks/conversations in `afterEach`; failures retain screenshots and Playwright traces in `test-results/` and HTML/JUnit reports.
