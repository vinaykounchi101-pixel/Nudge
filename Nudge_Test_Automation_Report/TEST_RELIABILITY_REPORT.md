# Test Reliability Report

- **Determinism:** `workers: 1` prevents shared `local-user` `agent_settings` races; all `23` Playwright E2E tests passed on a single clean run (`0` retries needed).
- **Explicit Waits:** All E2E specs use Playwright web-first assertions (`toBeVisible`, `toHaveCount`, `toHaveAttribute`, `expect.poll`) with zero arbitrary sleeps.
- **Negative / Regression Detection:** Controlled fixture verification confirmed that breaking `Toggle AI Agent` persistence (`PATCH /api/agent/settings`) or `POST /api/tasks` (HTTP 500) causes the updated assertions to fail as expected (`bothRegressionsDetected: true`).
- **Console & Network Monitoring:** `attachConsoleMonitor` in `tests/e2e/helpers.ts` asserts `0` uncaught `pageerror` exceptions and `0` `requestfailed` events.
- **Artifacts:** Playwright HTML report (`playwright-report/`), JUnit XML (`Nudge_Test_Automation_Report/playwright-junit.xml`), and `retain-on-failure` trace/screenshot configuration in `playwright.config.ts`.
