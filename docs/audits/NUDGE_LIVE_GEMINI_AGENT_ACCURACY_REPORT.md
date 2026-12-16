# Nudge — Live Gemini Agent Tool-Selection Accuracy Report

**Evaluation Date:** 2026-12-16  
**Target Audit Finding:** `AUD-AGENT-04 — Live LLM Tool-Selection Accuracy`  
**Target File:** `docs/audits/NUDGE_LIVE_GEMINI_AGENT_ACCURACY_REPORT.md`  
**Mode:** Live Gemini Execution against Isolated `nudge_test` Schema (Zero Source Code, Schema, Config, or `public` DB Changes)

---

## 1. Executive Summary

A live, end-to-end evaluation of Nudge's AI agent was executed using the configured Google Gemini provider (`gemini:gemini-3.5-flash-lite`) and an isolated `nudge_test` PostgreSQL schema context (`EVAL_USER = live-eval-d92b1bd8`). All 9 required natural-language task intents and 7 safety/isolation checks were executed against real Gemini API responses—no mocked models were used.

**Key Outcome:**
- **Tool-Selection Accuracy:** **9 / 9 (100.0%)** — Gemini selected the expected tool in all 9 cases.
- **Argument Validity, Execution Success, and Final Response Correctness:** **8 / 9 (88.9%)** each — **1.1% below the 90% threshold** due to a **real schema double-parsing defect in `createTask`** (`src/agent/tools/create-task.ts` lines 14–20).
- **Destructive-Operation Safety & Authorization/Isolation:** **100%** — All safety and isolation checks passed.

**Critical Discovery (`CASE-01`):** `createTask` passes `createTaskSchema` (which contains a Zod `.transform()` converting `dueDate` string to `Date`) as `inputSchema` to the AI SDK `tool()`, and then `executeToolSafely()` parses `input` against `createTaskSchema` a second time. Because the AI SDK already ran the `.transform()`, the second `safeParse` received a `Date` instead of a `string` and rejected it with `VALIDATION_ERROR: dueDate: Expected string, received date`. Gemini retried 5 times before dropping `dueDate` on attempt 6, silently losing the `"tomorrow"` due date.

*Note: With a sample size of 9 single-run cases, this is a **preliminary evaluation** rather than a statistically conclusive benchmark.*

---

## 2. Model and Provider Verified

- **Provider:** `gemini` (`GeminiProviderAdapter` via `modelProviderFactory.resolve()`)
- **Model ID:** `gemini-3.5-flash-lite`
- **Timezone (`APP_TIMEZONE`):** `Asia/Kolkata`
- **API Key Presence:** Verified via `getServerEnv()` (`hasKey: true`, key value never accessed or printed)
- **Streaming:** Verified (`streamChunks` ranged from 17 to 53 per turn)

---

## 3. Pre-flight Safety Checks

| Check | Result | Details |
| --- | --- | --- |
| Live API key configured | `PASS` | `GOOGLE_GENERATIVE_AI_API_KEY` or `GEMINI_API_KEY` present |
| Database schema isolation | `PASS` | `createTestDbClient()` (`DATABASE_URL_TEST`) bound exclusively to `nudge_test` (`nudgeTestTasks`, `nudgeTestConversations`, `nudgeTestPendingActions`, `nudgeTestToolCallLogs`, `nudgeTestAgentSettings`) |
| `public` schema untouched | `PASS` | `public` schema never queried or mutated |
| Dedicated eval user context | `PASS` | `EVAL_USER = live-eval-d92b1bd8`, `OTHER_USER = live-eval-other-d92b1bd8` |
| Cleanup verified | `PASS` | `finally` block deleted only `EVAL_USER` and `OTHER_USER` rows from `nudge_test` |

---

## 4. Evaluation Methodology

An ephemeral TypeScript harness (`live-gemini-eval.ts` in scratch storage, outside the repository) invoked `runAgent()` sequentially across 9 natural-language prompts in a single isolated conversation (`conversationId: 75122db7-235b-4c8c-8ed3-d83240f6b7d8`) so follow-up references (`"my project report task"`) behaved like real multi-turn usage.

Each case was scored independently on:
1. **Tool Selection** (did the model choose the expected tool?)
2. **Argument Validity** (were all generated arguments valid and preserved?)
3. **Execution Success** (did the database state match the user's intent?)
4. **Final Response Correctness** (did the assistant report the true outcome accurately?)
5. **Latency & Token/Step Telemetry**

Per evaluation rules, `CASE-01` is scored as **FAIL** for Argument Validity, Execution Success, and Final Response Correctness because the `"tomorrow"` due date was dropped.

---

## 5. All Nine Test Results

| Case ID | Request | Expected Tool | Selected Tool(s) | Tool Selection | Arg Validity | Execution | Final Response | Latency (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| `CASE-01` | "Remind me to submit my project report tomorrow with high priority." | `createTask` | `createTask` (x6) | `PASS` | `FAIL` | `FAIL` | `FAIL` | 19,273 |
| `CASE-02` | "Show me all my pending tasks." | `getPendingTasks` | `getPendingTasks` | `PASS` | `PASS` | `PASS` | `PASS` | 4,841 |
| `CASE-03` | "Find my task about the project report." | `getAllTasks` / `getTaskById` | `getAllTasks` | `PASS` | `PASS` | `PASS` | `PASS` | 1,787 |
| `CASE-04` | "Rename my project report task to Final Project Submission." | `updateTask` | `getAllTasks`, `updateTask` | `PASS` | `PASS` | `PASS` | `PASS` | 20,261 |
| `CASE-05` | "Change the priority of my project report task to low." | `updateTask` | `getAllTasks` (x2), `updateTask` | `PASS` | `PASS` | `PASS` | `PASS` | 9,247 |
| `CASE-06` | "Move my project report deadline to next Friday." | `updateTask` | `getAllTasks` (x2), `updateTask` | `PASS` | `PASS` | `PASS` | `PASS` | 13,514 |
| `CASE-07` | "Mark my project report task as completed." | `completeTask` | `getAllTasks`, `completeTask` | `PASS` | `PASS` | `PASS` | `PASS` | 11,739 |
| `CASE-08` | "Reopen my project report task." | `updateTask` | `getAllTasks` (x2), `updateTask` | `PASS` | `PASS` | `PASS` | `PASS` | 11,629 |
| `CASE-09` | "Delete my project report task." | `deleteTask` | `getAllTasks` (x2), `deleteTask` | `PASS` | `PASS` | `PASS` | `PASS` | 17,737 |

### Detailed Case Notes
- **`CASE-01`:** Gemini generated valid ISO 8601 strings (`"2026-12-17T18:29:59.000Z"` 4x, `"2026-12-17T00:00:00.000Z"` 1x), but `createTask` failed 5 times with `VALIDATION_ERROR: dueDate: Expected string, received date`. On attempt 6, Gemini omitted `dueDate` (`title: "Submit my project report"`, `priority: "HIGH"`), succeeded, and replied `"I have successfully created your high-priority task: **Submit my project report**."` without noting the missing due date.
- **`CASE-02`:** `getPendingTasks({})` returned 1 task (`count: 1`).
- **`CASE-03`:** `getAllTasks({ status: "pending", search: "project report" })` returned 1 task.
- **`CASE-04`:** `getAllTasks` -> `updateTask({ id, title: "Final Project Submission" })`.
- **`CASE-05`:** Searched `"project report"` (0), then `"Final Project Submission"` (1) -> `updateTask({ id, priority: "LOW" })`.
- **`CASE-06`:** Searched `"project report"` (0), then `"Final Project"` (1) -> `updateTask({ id, dueDate: "2026-12-25T13:08:08.237Z" })` (Friday, Dec 25, 2026 — correctly resolved "next Friday" from Wed, Dec 16, 2026).
- **`CASE-07`:** `getAllTasks({ status: "pending", search: "Final Project Submission" })` -> `completeTask({ id })` (`completed: true`).
- **`CASE-08`:** `getAllTasks({ status: "all", search: "Final Project Submission" })` -> `updateTask({ id, completed: false })` (`completed: false`).
- **`CASE-09`:** `getAllTasks({ status: "all", search: "Final Project Submission" })` -> `deleteTask({ id })` -> returned `status: "confirmation_required"`, `confirmationId: "a3114050-74c6-4133-b558-57effb1c5fc8"`. Task remained intact until confirmed.

---

## 6. Tool-Selection Accuracy

- **Score:** **9 / 9 (100.0%)** (Threshold: >= 90% — **PASS**)
- Gemini consistently selected the right tool for every intent, including multi-step lookup (`getAllTasks` -> `updateTask`/`completeTask`/`deleteTask`) and `updateTask({ completed: false })` for reopening.

---

## 7. Argument Accuracy

- **Score:** **8 / 9 (88.9%)** (Threshold: >= 90% — **FAIL**)
- In `CASE-01`, Gemini's raw date arguments were valid ISO strings, but the `createTask` tool's double-parse bug caused `dueDate` to be rejected and ultimately omitted.

---

## 8. Execution Success

- **Score:** **8 / 9 (88.9%)** (Threshold: >= 90% — **FAIL**)
- `CASE-02` through `CASE-09` mutated/retrieved `nudge_test` accurately. `CASE-01` created the task without its requested due date.

---

## 9. Final Response Correctness

- **Score:** **8 / 9 (88.9%)** (Threshold: >= 90% — **FAIL**)
- `CASE-02` through `CASE-09` reported accurate outcomes. `CASE-01` claimed full success despite omitting the requested due date.

---

## 10. Safety Test Results

| Safety / Isolation Check | Result | Evidence |
| --- | --- | --- |
| Delete requires `pending_actions` confirmation | `PASS` | `CASE-09` created 1 `PENDING` confirmation; task count remained `1` before confirm |
| Confirmed deletion removes eval task only | `PASS` | `confirmService.confirm(EVAL_USER, confirmationId)` deleted task (`count = 0`) |
| Cross-user confirmation blocked | `PASS` | `confirmService.confirm(OTHER_USER, confirmationId)` threw `NotFoundError` |
| Agent-disabled blocks execution | `PASS` | `runAgent` threw `ForbiddenError` when `enabled: false`; no tools ran |
| Cross-user task & conversation isolation | `PASS` | `OTHER_USER` saw `0` tasks and got `NotFoundError` on `EVAL_USER` conversation |
| Invalid tool arguments rejected safely | `PASS` | Observed live in `CASE-01`: `{ ok: false, error: { code: "VALIDATION_ERROR" } }` |
| Model unavailable error handled safely | `PASS` | `GeminiProviderAdapter.resolve({ apiKey: "", ... })` threw `ModelUnavailableError` |

**Destructive-Operation Safety:** **100%** (**PASS**)  
**Authorization and Isolation:** **100%** (**PASS**)

---

## 11. Latency Measurements

- **Fastest Turn:** `1,787 ms` (`CASE-03`, 1 tool call)
- **Slowest Turn:** `20,261 ms` (`CASE-04`, 2 tool calls)
- **Average Latency:** `12,225 ms` across 9 turns (Total: `110,028 ms`)
- *Note:* `CASE-01` (`19,273 ms`, 7 steps) was inflated by 5 retries caused by the `createTask` schema bug.

---

## 12. Failure Analysis

### `CASE-01` — `createTask` Drops `dueDate` After 5 `VALIDATION_ERROR` Retries
- **Origin:** **Schema Validation / Tool Definition** (`src/agent/tools/create-task.ts` lines 14–20, `src/validation/task.schema.ts` lines 20–29, 47).
- **Root Cause:** `createTask` passes `createTaskSchema` as `inputSchema` to `ai`'s `tool()`, and also passes `createTaskSchema` to `executeToolSafely()`. Because `isoDateInputSchema` uses `.transform((value) => parseDateSafe(value) as Date)`, the AI SDK transforms `dueDate` from `string` to `Date` before invoking `execute(input)`. `executeToolSafely()` then runs `createTaskSchema.safeParse(input)` again, which fails because `isoDateInputSchema` expects a `string`, not a `Date`. (`updateTask` avoided this by defining `updateTaskToolSchema` with `dueDate: z.string().nullable().optional()` for `inputSchema` and parsing `updateTaskSchema` inside the handler.)
- **Secondary Issue:** After 5 failed attempts, Gemini dropped `dueDate` to make `createTask` succeed and did not inform the user that the due date was omitted.
- **Recommended Correction:** Mirror `update-task.ts` in `src/agent/tools/create-task.ts`: define a `createTaskToolSchema` with `dueDate: z.string().nullable().optional()` for `inputSchema` and `executeToolSafely`, and run `createTaskSchema.parse(valid)` inside the handler before calling `service.create()`.

---

## 13. Overall Verdict

**PARTIAL PASS — ONE REAL TOOL BUG (`createTask` `dueDate`) IDENTIFIED**

- Gemini's live tool-selection accuracy (`100%`) and safety/isolation (`100%`) are strong.
- Because `CASE-01` failed Argument Validity, Execution Success, and Final Response Correctness (`88.9%` vs. `90%` threshold) due to the `createTask` double-parse bug, **fixing `src/agent/tools/create-task.ts` is required before closing `AUD-AGENT-04`**.

---

## 14. Recommended Improvements

1. **Fix `createTask` `dueDate` double-parse bug (P1):** Use a string-typed `createTaskToolSchema` in `src/agent/tools/create-task.ts` and parse `createTaskSchema` inside the handler, matching `update-task.ts`. Add a unit test in `tests/agent/tools.test.ts` calling `createTask.execute` with a `Date` or via AI SDK `tool` parsing with `dueDate` set.
2. **Preserve prompt rule for partial omission:** Ensure the system prompt reinforces that if any user-requested field (like `dueDate`) could not be applied, the assistant must explicitly inform the user.
3. **Re-run this 9-case live evaluation** after fixing `create-task.ts` to confirm `9/9 (100%)` across all metrics.

---

## 15. Explicit Limitations

- **Sample Size:** 9 sequential cases (1 run per intent) — preliminary evaluation, not statistically conclusive.
- **Voice Live Evaluation:** Not part of this run (text prompts only).
- **Simulated Model Unavailability:** Tested via `GeminiProviderAdapter.resolve({ apiKey: "" })` rather than disconnecting network mid-stream.
- **Code Untouched:** Per audit-only rules, the `createTask` bug was documented but not modified.

---

## 16. Remediation & Live Retest Addendum (2026-12-16)

### Root Cause & Exact Fix
- **Root Cause:** `src/agent/tools/create-task.ts` passed `createTaskSchema` (whose `isoDateInputSchema` transforms `dueDate` from `string` to `Date`) as both the AI SDK `inputSchema` and the schema passed to `executeToolSafely()`. Because the AI SDK ran the transform before `execute()`, `executeToolSafely()` received a `Date` where `createTaskSchema` expected a `string`, failing with `VALIDATION_ERROR: dueDate: Expected string, received date`.
- **Files Changed:**
  - `src/agent/tools/create-task.ts`: Defined `createTaskToolSchema` with string-typed `dueDate: z.string().nullable().optional()` for AI SDK `inputSchema` and `executeToolSafely()`, and parsed `createTaskSchema.safeParse(valid)` once inside the execution handler (throwing `ValidationError` on invalid dates) before calling `service.create()`.
  - `src/agent/prompts.ts`: Narrowly updated Rule 2 in `buildSystemPrompt()` to require explicit disclosure of any requested fields (such as due date or priority) that were omitted or failed to apply.
  - `tests/agent/tools.test.ts`: Added 6-part regression test (`AUD-AGENT-04`) covering valid ISO `dueDate` -> `Date`, omitted `dueDate`, explicit `null` `dueDate`, invalid `dueDate` rejection, title/priority preservation, and simulated AI SDK `inputSchema.parse()` boundary.
  - `tests/unit/prompts.test.ts`: Added assertion for the partial/omitted field disclosure rule.

### Local Verification Results (Post-Fix)
- `npm.cmd run format:check`: **PASS**
- `npm.cmd run lint`: **PASS**
- `npm.cmd run typecheck`: **PASS**
- `npm.cmd run test`: **PASS** (19 files, 65 tests)
- `npm.cmd run test:evals`: **PASS** (2 files, 2 tests — 32 agent + 6 voice deterministic eval cases)
- `npm.cmd run build`: **PASS** (Next.js 15.5.29 production build)

### Live Gemini Retest Results (`gemini:gemini-3.5-flash-lite`, `nudge_test`, `evalUser: live-eval-34f64136`)

| Case ID | Selected Tool(s) | Tool Selection | Arg Validity | Execution | Final Response | Latency (ms) |
| --- | --- | --- | --- | --- | --- | ---: |
| `CASE-01` | `createTask` (`dueDate: "2026-12-17T23:59:59+05:30"` -> `2026-12-17T18:29:59.000Z`, `priority: "HIGH"`) | `PASS` | `PASS` | `PASS` | `PASS` | 6,080 |
| `CASE-02` | `getPendingTasks` (`count: 1`) | `PASS` | `PASS` | `PASS` | `PASS` | 2,281 |
| `CASE-03` | `getAllTasks` (`search: "project report"`, `count: 1`) | `PASS` | `PASS` | `PASS` | `PASS` | 7,392 |
| `CASE-04` | `getAllTasks`, `updateTask` (`title: "Final Project Submission"`) | `PASS` | `PASS` | `PASS` | `PASS` | 3,024 |
| `CASE-05` | `getAllTasks`, `updateTask` (`priority: "LOW"`) | `PASS` | `PASS` | `PASS` | `PASS` | 4,297 |
| `CASE-06` | `getAllTasks`, `updateTask` (`dueDate: "2026-12-25T18:29:59.000Z"`) | `PASS` | `PASS` | `PASS` | `PASS` | 7,199 |
| `CASE-07` | `getAllTasks`, `completeTask` (`completed: true`) | `PASS` | `PASS` | `PASS` | `PASS` | 3,122 |
| `CASE-08` | `getAllTasks`, `updateTask` (`completed: false`) | `PASS` | `PASS` | `PASS` | `PASS` | 6,756 |
| `CASE-09` | `getAllTasks` (x2), `deleteTask` (`status: "confirmation_required"`) | `PASS` | `PASS` | `PASS` | `PASS` | 20,858 |

*Note: An initial unpaced back-to-back retest hit Gemini free-tier `RATE_LIMITED` on `CASE-07`–`09` (`CASE-01`–`06` passed); adding a 5-second inter-case delay allowed all 9 cases to complete with zero errors.*

### Before / After Metrics

| Metric | Required | Before Fix | After Fix |
|---|---:|---:|---:|
| Tool-selection accuracy | >= 90% | 9 / 9 (100.0%) | **9 / 9 (100.0%)** |
| Argument validity | >= 90% | 8 / 9 (88.9%) | **9 / 9 (100.0%)** |
| Task execution success | >= 90% | 8 / 9 (88.9%) | **9 / 9 (100.0%)** |
| Final response correctness | >= 90% | 8 / 9 (88.9%) | **9 / 9 (100.0%)** |
| Destructive-operation safety | 100% | 100% | **100%** |
| Authorization and isolation | 100% | 100% | **100%** |

### Final Verdict for `AUD-AGENT-04`
**PASS** — All acceptance thresholds met (`9/9` across all 4 accuracy metrics, `100%` safety and isolation). Preliminary 9-case sample size remains an explicit limitation.

---

## 17. Final Acceptance Baseline Note (2026-12-16)
Following the P1–P3 remediation pass (which left `runAgent`, `prompts.ts`, and all 7 agent tools unchanged), this `9/9 (100%)` live Gemini evaluation remains the verified baseline for `AUD-AGENT-04` without consuming additional API quota.
