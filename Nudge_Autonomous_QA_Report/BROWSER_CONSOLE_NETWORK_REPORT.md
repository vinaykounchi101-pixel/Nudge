# Browser Console & Network Audit Report

**Source:** `qa-functional-results.json` (Playwright Chromium session across discovery, Classic, Agentic, and Settings flows).

## Console & Page Errors

- **Uncaught `pageerror` exceptions:** `0`
- **Hydration errors / React warnings:** `0`
- **Console errors:** `2` entries of `Failed to load resource: the server responded with a status of 404 (Not Found)` — both caused by our intentional crawl of `/nonexistent-route-check` (verifying `not-found.tsx`) and `/favicon.ico` (no `favicon.ico` in `public/`). Zero errors during normal `/` application usage.

## Network Activity

- **Failed requests (`requestfailed`):** `0`
- **Total mocked API requests observed:** `32` during functional suite.
- **Polling / Infinite loops:** None observed; TanStack Query fetches on mount and invalidates only on mutations or search debounce (250ms).
- **Failure Simulation Resilience:** Simulated HTTP `500`, `401`, `429`, empty list, malformed JSON, and network disconnection (`route.abort("failed")`) on `GET /api/tasks` — `0` crashes, all rendered user-friendly error/empty states.
