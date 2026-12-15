# Testing Strategy — Nudge

| Suite | Command | Scope | Network / Real Model |
|---|---|---|---|
| **Unit & Deterministic Agent** | `npm run test` | Services (mocked repos), validation, error mapping, agent tools/loop (mocked model) | None |
| **Integration** | `npm run test:integration` | Repositories and API routes against isolated test DB (`DATABASE_URL_TEST`) | Local/Test DB only |
| **End-to-End** | `npm run test:e2e` | Browser flows via Playwright | Local dev server |
| **Live Smoke** | `npm run test:live` | Real AI provider smoke check (manual only, never in CI) | Real provider API |

Every bug fix requires a regression test. Requirement IDs (e.g., `FR-TASK-001`) should be referenced in test descriptions.
