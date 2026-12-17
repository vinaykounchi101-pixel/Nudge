# E2E Test Coverage

**Command:** `npm.cmd run test:e2e` (after `preflight-test-db.mjs` passed)  
**Result:** **23 passed, 0 failed, 0 skipped** (`29.3s`)

| Spec File                                | Tests | Passed | Failed | Coverage                                                                                                                                                            |
| ---------------------------------------- | ----- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/e2e/agent.spec.ts` _(remediated)_ | 1     | 1      | 0      | `SettingsModal` `Toggle AI Agent` persistence across reload, `"AI Agent is disabled"` banner + disabled input, Classic task create/delete while disabled, re-enable |
| `tests/e2e/tasks.spec.ts` _(remediated)_ | 1     | 1      | 0      | Mobile `360×780` `MobileNav` `Today` view, create `HIGH` task, edit, complete, `Filters` → `Completed` + search, reopen, delete confirmation dialog                 |
| `tests/e2e/classic-workflows.spec.ts`    | 1     | 1      | 0      | Classic CRUD, reload persistence, complete, Completed view, search, DateStrip, delete                                                                               |
| `tests/e2e/agentic-sync.spec.ts`         | 1     | 1      | 0      | NL create/update/complete, confirmation & cancellation single-execution, Classic ↔ Agentic sync + reload                                                            |
| `tests/e2e/theme-and-failure.spec.ts`    | 8     | 8      | 0      | Light/Dark Graphite (`rgb(16, 17, 20)`) + reload, HTTP 400/401/403/404/429/500, offline abort + input preservation                                                  |
| `tests/e2e/responsive.spec.ts`           | 10    | 10     | 0      | All 10 viewports (`320×720` to `1920×1080`) × Classic/Agentic × Light/Dark                                                                                          |
| `tests/e2e/voice.spec.ts`                | 1     | 1      | 0      | Voice controls render, language persistence, Classic independence                                                                                                   |

## Legacy Test Remediation Mapping

1. **`tests/e2e/agent.spec.ts`:**
   - Mapped top-level `Toggle AI Agent` switch → `Open settings` button → `dialog` `Toggle AI Agent` switch (`aria-checked` + reload persistence + re-enable).
   - Mapped `"Agent Disabled"` banner → `"AI Agent is disabled. Classic task management remains active."` + disabled `Agent message input`.
   - Scoped `TaskForm` `Title` input to `dialog`.
2. **`tests/e2e/tasks.spec.ts`:**
   - Switched mobile `360×780` view to Classic `Today` via `MobileNav` (`Today` heading).
   - Scoped `TaskForm` `Title` input to `dialog`.
   - Mapped `Completed` / `All` status filters to `Filters` button → `Filter by status` group (`Completed` / `All`).
   - Verified negative regression detection in controlled fixture (`bothRegressionsDetected: true`).
