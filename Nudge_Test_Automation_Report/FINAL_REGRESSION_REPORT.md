# Final Regression Report

| Check / Suite                    | Command                         | Result   | Details                                                        |
| -------------------------------- | ------------------------------- | -------- | -------------------------------------------------------------- |
| Formatting                       | `npm.cmd run format:check`      | **PASS** | `prettier --check .` exited 0                                  |
| ESLint                           | `npm.cmd run lint`              | **PASS** | `eslint .` exited 0                                            |
| TypeScript                       | `npm.cmd run typecheck`         | **PASS** | `tsc --noEmit` exited 0                                        |
| Unit & Agent Tests               | `npm.cmd run test`              | **PASS** | 19 files, 70 tests passed                                      |
| Agent & Voice Evals              | `npm.cmd run test:evals`        | **PASS** | 2 files, 2 suites passed                                       |
| DB Preflight (`nudge_test`)      | `npm.cmd run db:preflight:test` | **PASS** | DNS, DB, `nudge_test`, 7/7 tables, `public` isolation verified |
| Integration Tests (`nudge_test`) | `npm.cmd run test:integration`  | **PASS** | 6 files, 10 tests passed                                       |
| Playwright E2E (`nudge_test`)    | `npm.cmd run test:e2e`          | **PASS** | **23 passed, 0 failed, 0 skipped** (`29.3s`)                   |
| Production Build                 | `npm.cmd run build`             | **PASS** | `next build` exited 0                                          |

**Total Executed:** `105` (`70` unit/agent + `2` eval suites + `10` integration + `23` E2E) → **105 passed, 0 failed, 0 skipped, 0 blocked**.
