# Nudge — Core TODO + Agent Product Readiness Audit

**Audit Date:** 2026-12-16  
**Scope:** Core Classic TODO + Agentic TODO + Multilingual Voice + Hybrid Experience (Audit Only — No Code, Schema, Config, or Git Changes)  
**Target File:** `docs/audits/NUDGE_CORE_PRODUCT_READINESS_AUDIT.md`

---

## 1. Executive Summary

An evidence-based, read-only product readiness audit of **Nudge** was conducted across repository architecture, Classic TODO, Agentic TODO, Multilingual Voice, Hybrid synchronization, UI/UX & responsiveness, security & reliability, and automated testing.

Nudge is built on a clean, modular monolith architecture (Next.js 15 App Router, React 19, TypeScript strict mode, Drizzle ORM + Supabase PostgreSQL, Zod, TanStack Query, Vercel AI SDK with a provider-neutral adapter boundary, Vitest, and Playwright). Classic TODO and Agentic TODO genuinely share the same `TaskService`, `TaskRepository`, Zod schemas, and PostgreSQL `tasks` table, with strict ESLint `no-restricted-imports` rules enforcing architectural boundaries.

All non-destructive automated quality gates executed during this audit passed:
- `npm.cmd run format:check` (**PASS**)
- `npm.cmd run lint` (**PASS**)
- `npm.cmd run typecheck` (**PASS**)
- `npm.cmd run test` — 19 files, 64 unit/component/agent tests (**PASS**)
- `npm.cmd run test:evals` — 2 files, 32 agent + 6 voice deterministic eval cases (**PASS**)
- `npm.cmd run build` — Next.js production build (**PASS**)

No `CRITICAL` or `HIGH` functional blockers were found in the core single-user Classic + Agentic TODO product. However, several `MEDIUM` and `LOW` defects and polish gaps affect API error consistency, Hybrid UI state synchronization, modal focus accessibility, and evaluation realism.

---

## 2. Overall Product Readiness Verdict

**Verdict:** **READY FOR CONTROLLED SINGLE-USER USE / NEAR-READY FOR PRODUCT RELEASE (WITH MINOR P1–P3 REMEDIATIONS)**

- **Classic TODO:** **Usable and complete** for single-user task management.
- **Agentic TODO:** **Usable** (architecture, 7 tools, streaming, confirmation gating, and disable enforcement are solid; live LLM behavior was not re-executed in this audit).
- **Hybrid Experience:** **Usable**, with minor UI/UX friction (desktop "Manual Tasks" button no-op, missing conversation-load error UI, and reloaded confirmation card status reset).
- **Production Multi-User Deployment:** **Blocked** as expected until Phase 4 Authentication replaces `DEFAULT_LOCAL_USER_ID = "local-user"`.

**Finding Summary (21 Findings Total):**
- **PASS:** 9
- **PARTIAL:** 10
- **FAIL:** 0
- **NOT VERIFIED:** 1
- **NOT RUN:** 1

---

## 3. Audit Scope

This audit evaluated:
1. Repository structure, layer boundaries, and shared domain logic (`src/`).
2. Classic TODO end-to-end capabilities (`src/features/tasks/`, `src/app/api/tasks/`, `src/server/services/task.service.ts`, `src/server/repositories/task.repository.ts`).
3. Agentic TODO orchestration, provider adapter, 7 tools, and confirmation flow (`src/agent/`, `src/app/api/chat/`, `src/app/api/confirmations/`, `src/server/services/confirmation.service.ts`).
4. Multilingual Voice input/output (`src/agent/providers/voice*`, `src/server/services/voice.service.ts`, `src/app/api/voice/`, `src/features/agent/hooks/use-voice-session.ts`, `VoiceControls.tsx`).
5. Hybrid mode switching, synchronization, and disabled-agent behavior (`HybridWorkspace.tsx`, `ChatPanel.tsx`, `AgentToggleControl.tsx`).
6. UI/UX, responsiveness, and accessibility (`Dialog`, `TasksWorkspace`, `ChatPanel`).
7. Security, privacy, and reliability controls.
8. Test suites (`tests/unit`, `tests/agent`, `tests/evals`, `tests/integration`, `tests/e2e`, `tests/live`).

---

## 4. Repository and Architecture Findings

### `AUD-ARCH-01` — Modular Monolith & Layer Boundary Enforcement
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `eslint.config.mjs` (lines 27–94), `src/agent/tools/index.ts`, `src/server/services/task.service.ts`, `src/server/repositories/task.repository.ts`
- **Inspected:** ESLint `no-restricted-imports` rules and imports across `src/app/api/*`, `src/server/services/*`, `src/server/repositories/*`, `src/agent/tools/*`, `src/components/*`, and `src/features/*`.
- **Expected:** Strict unidirectional dependencies with no UI-to-DB or tool-to-repository bypasses.
- **Actual:** Enforced by ESLint (`npm.cmd run lint` passed with 0 errors). `src/app/api/health/route.ts` is the sole documented exemption for `checkDatabaseHealth()`.

### `AUD-ARCH-02` — Shared Task Domain Between Classic and Agentic Modes
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/server/services/task.service.ts` (lines 14–100), `src/agent/tools/*.ts`, `src/app/api/tasks/*.ts`
- **Inspected:** Task API routes and all 7 agent tools.
- **Expected:** Classic and Agentic modes share `TaskService`, `TaskRepository`, Zod schemas (`src/validation/task.schema.ts`), and PostgreSQL `tasks` table.
- **Actual:** Confirmed. All 7 agent tools delegate to `TaskService` or `ConfirmationService` (which delegates deletion to `TaskService.delete`). No duplicate task database or business logic exists.

### `AUD-ARCH-03` — Empty Future-Phase Scaffolding Directories
- **Classification:** `PARTIAL`
- **Severity:** `LOW`
- **Location:** `src/features/{calendar,dashboard,focus,goals,habits,notes,notifications,projects,search,settings}`, `src/app/(auth)`, `src/components/{feedback,layout,navigation,shared}`, `src/server/{integrations,permissions,workflows}`, `src/agent/{capabilities,evaluations,memory}`
- **Inspected:** Directory listing of `src/`.
- **Expected:** Clean repository with no unexpected dead code; future-phase folders remain unimplemented per phase gates.
- **Actual:** Empty placeholder directories exist from Phase 0 initialization. They contain no dead code or premature implementation, but should be tracked as intentional scaffolding.
- **Recommended Correction:** Keep as-is until respective discovery-gated phases are approved.

---

## 5. Classic TODO Audit

| Capability | Status | Evidence |
| --- | --- | --- |
| Create task | `PASS` | `TaskForm.tsx` -> `useCreateTaskMutation` -> `POST /api/tasks` -> `TaskService.create` |
| View task list | `PASS` | `TasksWorkspace.tsx` -> `useTasksQuery` -> `GET /api/tasks` -> `TaskService.list` |
| Retrieve single task | `PARTIAL` | `GET /api/tasks/[id]` implemented; UI opens `TaskForm` edit modal rather than a read-only detail view |
| Update task | `PASS` | `TaskForm.tsx` -> `PATCH /api/tasks/[id]` -> `TaskService.update` |
| Delete task | `PASS` | `DeleteTaskDialog.tsx` -> `DELETE /api/tasks/[id]` -> `TaskService.delete` |
| Complete / Reopen task | `PASS` | `TaskItem.tsx` -> `POST /api/tasks/[id]/complete` (complete) & `PATCH /api/tasks/[id]` (`completed: false` reopen); idempotent in `TaskService` |
| Search, Filter, Sort | `PASS` | `TaskFilters.tsx` + `TaskRepository.list` (`status`, `priority`, `q` with `escapeLikePattern`, `sortBy`, `sortOrder`) |
| Priority & Due-date / Overdue | `PASS` | `LOW`/`MEDIUM`/`HIGH` badges; `toDateTimeLocalValue`/`fromDateTimeLocalValue`; `isTaskOverdue` |
| Loading / Empty / Error states | `PASS` | `TaskList.tsx` skeleton loader, empty/filtered states, error alert with Retry |

### `AUD-CLASSIC-01` — Core Classic TODO Workflow
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/features/tasks/components/TasksWorkspace.tsx` (lines 36–195), `src/server/services/task.service.ts` (lines 14–100), `src/server/repositories/task.repository.ts` (lines 41–217)
- **Inspected & Executed:** Code inspection + `tests/unit/components/tasks-ui.test.tsx` (5 tests passed) + `tests/unit/task-service.test.ts` (4 tests passed).
- **Expected & Actual:** All core Classic TODO CRUD, filtering, sorting, priority, due-date, overdue, and state handling are implemented and connected to the real backend.

### `AUD-CLASSIC-02` — `TaskForm` Submit Error Rejection & Un-debounced Search
- **Classification:** `PARTIAL`
- **Severity:** `LOW`
- **Location:** `src/features/tasks/components/TaskForm.tsx` (lines 65–101, 116), `src/features/tasks/components/TaskFilters.tsx` (lines 63–70)
- **Inspected:** `TaskForm.handleSubmit` and `TaskFilters` search input.
- **Expected:** Failed `onCreate`/`onUpdate` mutations are caught cleanly without unhandled promise rejections; search input avoids excessive API requests per keystroke.
- **Actual:** `onSubmit={(e) => void handleSubmit(e)}` discards rejected promises from `createMutation.mutateAsync` / `updateMutation.mutateAsync` (error is still shown via `serverError`, but an unhandled rejection can fire in the browser). `TaskFilters` fires `GET /api/tasks` on every keystroke without debouncing.
- **Recommended Correction:** Wrap `onCreate`/`onUpdate` in `try/catch` inside `TaskForm.handleSubmit` and add a 200–300ms debounce to `filters.q` in `TasksWorkspace`/`TaskFilters`.

---

## 6. Agentic TODO Audit

### `AUD-AGENT-01` — Provider-Neutral Adapter, Orchestration & 7 Approved Tools
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/agent/providers/types.ts`, `src/agent/providers/gemini.adapter.ts`, `src/agent/run-agent.ts`, `src/agent/prompts.ts`, `src/agent/tools/index.ts`
- **Inspected & Executed:** Code inspection of all 7 tools (`createTask`, `getAllTasks`, `getTaskById`, `updateTask`, `deleteTask`, `completeTask`, `getPendingTasks`), `buildSystemPrompt`, and `runAgent`; executed `tests/agent/tools.test.ts` (4 tests passed) and `tests/agent/orchestration.test.ts` (7 tests passed).
- **Expected & Actual:** `runAgent` enforces `agentSettingsService.assertEnabled`, isolates conversation history (`MAX_HISTORY_MESSAGES`), bounds steps (`MAX_AGENT_STEPS`), tokens (`MAX_OUTPUT_TOKENS`), and timeouts (`AI_REQUEST_TIMEOUT_MS`), injects `userId` from server context, and validates all tool inputs with Zod returning `{ ok: true, data } | { ok: false, error }`.

### `AUD-AGENT-02` — Backend-Enforced Destructive Confirmation (`deleteTask`)
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/agent/tools/delete-task.ts` (lines 15–52), `src/server/services/confirmation.service.ts` (lines 22–132), `src/app/api/confirmations/[id]/confirm/route.ts` (lines 11–18)
- **Inspected & Executed:** Code inspection + `tests/unit/agent-services.test.ts` + `tests/agent/orchestration.test.ts`.
- **Expected & Actual:** `deleteTask` never deletes directly; it creates a user-bound, expiring, single-use `pending_actions` record (`status: "confirmation_required"`). Deletion only occurs when `POST /api/confirmations/[id]/confirm` validates ownership, `PENDING` state, expiry, and `agentSettingsService.assertEnabled(userId)`.

### `AUD-AGENT-03` — Malformed JSON Handling in Agent & Voice API Routes
- **Classification:** `PARTIAL`
- **Severity:** `MEDIUM`
- **Location:** `src/app/api/chat/route.ts` (line 13), `src/app/api/agent/settings/route.ts` (line 35), `src/app/api/conversations/[id]/route.ts` (line 27), `src/app/api/voice/synthesize/route.ts` (line 10)
- **Inspected:** Request body parsing across all API routes.
- **Expected:** Malformed JSON payloads return HTTP `400` (`VALIDATION_ERROR`), matching `parseJsonBody()` in `src/app/api/tasks/route.ts` (lines 10–16).
- **Actual:** Calling `await request.json()` directly without a `try/catch` wrapping `SyntaxError` into `ValidationError` causes `handleRoute` (`src/server/api/response.ts` lines 68–79) to return HTTP `500 INTERNAL`.
- **Reproduction Steps:** Send `POST /api/chat` with `Content-Type: application/json` and body `{invalid`.
- **Recommended Correction:** Extract a shared `parseJsonBody(request)` helper in `src/server/api/response.ts` and use it across all JSON `POST`/`PATCH` routes.

### `AUD-AGENT-04` — Live LLM Tool-Selection Accuracy
- **Classification:** `NOT VERIFIED`
- **Severity:** `MEDIUM`
- **Location:** `tests/live/gemini-smoke.test.ts`
- **Inspected:** `tests/live/gemini-smoke.test.ts` and prior `NUDGE_PHASE2_LIVE_GEMINI_SMOKE_TEST_REPORT.md`.
- **Expected:** Live Gemini model accurately selects tools for natural-language requests (create, list pending, find, update title/priority/dueDate, complete, reopen, delete).
- **Actual:** Live Gemini tests were intentionally not run in this audit to avoid consuming external API quota. Prior smoke report verified `gemini-3.5-flash-lite` connectivity, but full multi-turn natural-language accuracy across all 9 example intents was not live-tested here.

---

## 7. Voice Experience Audit

### `AUD-VOICE-01` — Multilingual Voice Pipeline & Privacy Controls
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/agent/providers/voice.types.ts`, `src/agent/providers/gemini-voice.adapter.ts`, `src/server/services/voice.service.ts`, `src/app/api/voice/transcribe/route.ts`, `src/features/agent/hooks/use-voice-session.ts`
- **Inspected & Executed:** Code inspection + `tests/unit/voice-service.test.ts` (6 tests passed) + `tests/unit/voice-transcribe-route.test.ts` (4 tests passed) + `tests/unit/components/voice-ui.test.tsx` (4 tests passed).
- **Expected & Actual:** Supports `auto`, `en-IN`, `hi-IN`, `hinglish`, and `mr-IN`. Uses Web Speech API primary with `MediaRecorder` + Gemini `/api/voice/transcribe` fallback; puts transcript in input for user review (`voiceAutoSend` defaults to `false`); speaks only verified final assistant text (`ChatPanel.tsx` lines 196–214) via Gemini TTS primary with `SpeechSynthesis` device-voice fallback; enforces MIME/10 MB pre-buffer validation, agent-enabled checks, zero raw audio persistence, and redacted logging.

### `AUD-VOICE-02` — Mute Pre-Toggle & Live Browser/Device Voice Accuracy
- **Classification:** `PARTIAL`
- **Severity:** `LOW`
- **Location:** `src/features/agent/components/VoiceControls.tsx` (lines 112–157), `src/features/agent/utils/voice-browser.ts` (lines 69–114)
- **Inspected:** `VoiceControls` rendering logic and `useVoiceSession` fallback behavior.
- **Expected:** Users can mute TTS at any time; Hindi/Hinglish/Marathi recognition and playback work reliably.
- **Actual:** The Mute button is rendered inside `{hasReplayableText && (...)}`, so users cannot mute voice output before the first assistant reply arrives (though `voiceTtsEnabled` defaults to `false`). Live microphone capture and `SpeechSynthesis` Hindi/Marathi device voices were not tested in a live browser during this audit.
- **Recommended Correction:** Render the Mute/Unmute button whenever `voiceTtsEnabled` is on (or always in `VoiceControls`), independent of `hasReplayableText`.

---

## 8. Hybrid Experience Audit

### `AUD-HYBRID-01` — Mode Synchronization & Agent Disable Enforcement
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/features/agent/components/HybridWorkspace.tsx`, `src/features/agent/components/ChatPanel.tsx` (lines 186–194, 335–355), `src/agent/run-agent.ts` (line 111), `src/server/services/voice.service.ts` (lines 72, 122), `src/app/api/confirmations/[id]/confirm/route.ts` (line 14)
- **Inspected:** Query invalidation, backend `assertEnabled` guards, and disabled UI banners.
- **Expected:** Tasks created/updated/completed by the agent appear in Classic TODO; manual Classic TODO changes are visible to the agent; disabling the agent blocks all agent/voice/confirm endpoints while Classic TODO remains operational.
- **Actual:** Confirmed. `ChatPanel` invalidates `["tasks"]` when mutating tools succeed; `useConfirmActionMutation` invalidates `["tasks"]` on delete confirmation; `runAgent` reads live PostgreSQL state via `TaskService` on every tool call.

### `AUD-HYBRID-02` — Desktop "Manual Tasks" Button No-Op in `ChatPanel`
- **Classification:** `PARTIAL`
- **Severity:** `MEDIUM`
- **Location:** `src/features/agent/components/HybridWorkspace.tsx` (line 112), `src/features/agent/components/ChatPanel.tsx` (lines 286–295)
- **Inspected:** `HybridWorkspace` passes `onReturnToManual={() => setMobileTab("tasks")}` unconditionally to `ChatPanel`.
- **Expected:** "Manual Tasks" button inside `ChatPanel` should only appear on mobile/tablet (`< lg`) where tab switching applies.
- **Actual:** On desktop (`>= lg`), both panels are already side-by-side, yet the "Manual Tasks" button remains visible and clicking it updates `mobileTab` with no visible effect.
- **Recommended Correction:** Add `lg:hidden` to the "Manual Tasks" button in `ChatPanel.tsx` (or pass `onReturnToManual` only when needed).

### `AUD-HYBRID-03` — Missing Error/Retry UI for Conversation Load Failures
- **Classification:** `PARTIAL`
- **Severity:** `MEDIUM`
- **Location:** `src/features/agent/components/ChatPanel.tsx` (lines 129–130, 242–250)
- **Inspected:** `conversationsQuery` and `detailQuery` usage in `ChatPanel.tsx`.
- **Expected:** If loading the conversation list or selecting a conversation fails, the user sees an error banner with a Retry action (Journey 5).
- **Actual:** `detailQuery.error` and `conversationsQuery.error` are not rendered in `ChatPanel.tsx` or `ConversationSidebar.tsx`.
- **Recommended Correction:** Render an inline `role="alert"` banner with a Retry button when `detailQuery.isError` or `conversationsQuery.isError` is true.

### `AUD-HYBRID-04` — Reloaded Conversation Resets `ConfirmationCard` Visual State
- **Classification:** `PARTIAL`
- **Severity:** `MEDIUM`
- **Location:** `src/features/agent/components/ConfirmationCard.tsx` (lines 26–28), `src/features/agent/components/ChatPanel.tsx` (lines 416–429)
- **Inspected:** `ConfirmationCard` local `useState("pending")` initialization when rendering persisted `tool-invocation` parts.
- **Expected:** Reloading a conversation should display whether a confirmation was already `CONFIRMED`, `CANCELLED`, or `EXPIRED`.
- **Actual:** `ConfirmationCard` always initializes to `"pending"` on reload. Clicking Confirm again is safely rejected by the backend (`409 Conflict`), displaying an error, which is safe but confusing UX.
- **Recommended Correction:** Include pending-action status in `GET /api/conversations/[id]` (or query pending confirmations for the active conversation) and pass the resolved status to `ConfirmationCard`.

---

## 9. UI/UX and Responsive Audit

### `AUD-UI-01` — Modal Dialog Focus Trap & Focus Restoration
- **Classification:** `PARTIAL`
- **Severity:** `MEDIUM`
- **Location:** `src/components/ui/dialog.tsx` (lines 13–72)
- **Inspected:** `Dialog` keyboard and ARIA implementation.
- **Expected:** Accessible modal dialog traps `Tab`/`Shift+Tab` focus inside the dialog and restores focus to the trigger element on close.
- **Actual:** `Dialog` implements `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, `Escape` handling, and backdrop click, but does not trap focus or restore focus on close.
- **Recommended Correction:** Add focus-trap handling and restore `document.activeElement` when `open` transitions to `false`.

**Additional UI/UX Observations (INFORMATIONAL):**
- **Visual Hierarchy & Design Direction:** Clean, minimal, Apple-inspired neutral palette (`neutral-900`, subtle borders, crisp typography, restrained spacing) across `TasksWorkspace` and `HybridWorkspace`. Not a generic chat-only UI; tasks remain primary on the left (7/12 columns on desktop) with a "Focus Manual Tasks" toggle.
- **Responsive Layout:** Mobile (`< lg`) provides a clean 2-tab switcher (`Tasks (Manual)` / `AI Agent`), and `TaskItem` stacks actions cleanly on 360px viewports.

---

## 10. Security and Reliability Audit

### `AUD-SEC-01` — Core Security, Isolation & Privacy Controls
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/lib/constants/index.ts`, `src/agent/run-agent.ts`, `src/server/services/confirmation.service.ts`, `src/server/services/voice.service.ts`, `src/server/api/response.ts`
- **Inspected:** User scoping, prompt-injection defenses, confirmation replay/expiry, error sanitization, logging, and audio retention.
- **Expected & Actual:**
  - `userId` is always resolved server-side via `getCurrentUserId()` and never accepted from tool schemas or model output.
  - All task, conversation, confirmation, and tool-log queries filter by `userId`.
  - `pending_actions` uses atomic conditional transition (`transitionFromPending`), expiry check, and `userId` scoping.
  - `handleRoute` strips stack traces and internal error details, returning `x-request-id` and safe `AppError` messages.
  - No `dangerouslySetInnerHTML` usage anywhere in `src/`.
  - Voice service never persists raw audio and logs only redacted metadata.

### `AUD-SEC-02` — Single-User Local Identity Placeholder
- **Classification:** `PARTIAL`
- **Severity:** `INFORMATIONAL`
- **Location:** `src/lib/constants/index.ts` (lines 2–11)
- **Inspected:** `getCurrentUserId()` returns `DEFAULT_LOCAL_USER_ID` (`"local-user"`).
- **Expected & Actual:** Matches approved Phase 1–3 single-user scope. Multi-user production deployment requires Phase 4 authentication to replace `getCurrentUserId()`.

---

## 11. Testing and Quality Audit

### `AUD-TEST-01` — Safe Non-Destructive Checks Executed in This Audit
- **Classification:** `PASS`
- **Severity:** `INFORMATIONAL`
- **Executed:** `format:check`, `lint`, `typecheck`, `test` (19 files, 64 tests), `test:evals` (2 files, 2 tests), and `build` — all exited with code 0.

### `AUD-TEST-02` — Deterministic Mocked Evals vs. Live LLM Accuracy
- **Classification:** `PARTIAL`
- **Severity:** `MEDIUM`
- **Location:** `tests/evals/agent-evals.test.ts` (lines 26–49), `tests/evals/voice-evals.test.ts` (lines 54–71)
- **Inspected:** Evaluation test harnesses.
- **Expected:** Clear distinction between deterministic orchestration/safety regression tests and live LLM tool-selection accuracy benchmarks.
- **Actual:** Both eval suites use `MockLanguageModelV3` with test-synthesized tool calls (`buildInputForTool(evalCase.expectedTool, evalCase)`). They reliably verify orchestration, schema validation, confirmation gating, and failure honesty, but do not measure live Gemini tool-selection accuracy.
- **Recommended Correction:** Document this distinction clearly and add a periodic non-CI live eval runner for tool-selection accuracy when quota permits.

### `AUD-TEST-03` — Integration, E2E, and Live Smoke Suites
- **Classification:** `NOT RUN`
- **Severity:** `INFORMATIONAL`
- **Location:** `tests/integration/*`, `tests/e2e/*`, `tests/live/gemini-smoke.test.ts`
- **Reason Not Run:** Intentionally skipped in this audit-only session to comply with preservation rules (no database writes/cleanup, no external API quota consumption). `tests/integration` targets `nudge_test`, whereas `tests/e2e` hits `localhost:3000` (`public` schema).

---

## 12. End-to-End Journey Results

| Journey | Verdict | Basis / Notes |
| --- | --- | --- |
| **Journey 1 — Manual Task Management** | `PASS` (Code + Unit/Component Tests) | Implemented end-to-end across `TasksWorkspace`, `/api/tasks*`, `TaskService`, `TaskRepository`. Live browser E2E (`tests/e2e/tasks.spec.ts`) `NOT RUN` in this audit. |
| **Journey 2 — Agent Task Management** | `PARTIAL` (Code + Mocked Orchestration) | Streaming, tool execution, and Classic TODO cache invalidation (`["tasks"]`) verified in code & mocked tests; live Gemini execution `NOT VERIFIED` in this audit. |
| **Journey 3 — Voice Task Management** | `PARTIAL` (Code + Unit/Component Tests) | Web Speech + Gemini fallback, transcript review, and TTS/SpeechSynthesis fallback verified in code & unit tests; live mic/audio hardware `NOT VERIFIED`. |
| **Journey 4 — Agent Disabled** | `PASS` (Code + Unit/Agent Tests) | `agentSettingsService.assertEnabled` blocks `/api/chat`, `/api/voice/*`, `/api/confirmations/*/confirm`; `ChatPanel` disables input/voice; Classic TODO remains fully active. |
| **Journey 5 — Failure Recovery** | `PARTIAL` | Gemini/tool/validation/mic errors handled; **gap:** missing error/retry UI for `detailQuery.error` / `conversationsQuery.error` (`AUD-HYBRID-03`) and `500` on malformed JSON in 4 routes (`AUD-AGENT-03`). |

---

## 13. Critical and High-Priority Defects

**None.** No `CRITICAL` or `HIGH` defects were identified in the Core Classic TODO + Agentic TODO + Voice implementation.

---

## 14. Medium- and Low-Priority Improvements

| ID | Severity | Summary | Location |
| --- | --- | --- | --- |
| `AUD-AGENT-03` | `MEDIUM` | Malformed JSON returns `500` instead of `400` in 4 agent/voice routes | `src/app/api/{chat,agent/settings,conversations/[id],voice/synthesize}/route.ts` |
| `AUD-HYBRID-02` | `MEDIUM` | "Manual Tasks" button in `ChatPanel` visible on desktop as a no-op | `src/features/agent/components/ChatPanel.tsx` |
| `AUD-HYBRID-03` | `MEDIUM` | Missing error/retry UI when conversation list or detail fetch fails | `src/features/agent/components/ChatPanel.tsx` |
| `AUD-HYBRID-04` | `MEDIUM` | Reloaded conversations reset `ConfirmationCard` to `"pending"` | `src/features/agent/components/ConfirmationCard.tsx` |
| `AUD-UI-01` | `MEDIUM` | `Dialog` lacks keyboard focus trap and focus restoration on close | `src/components/ui/dialog.tsx` |
| `AUD-TEST-02` | `MEDIUM` | Eval suites test mocked orchestration, not live LLM tool selection | `tests/evals/{agent,voice}-evals.test.ts` |
| `AUD-CLASSIC-02` | `LOW` | `TaskForm` unhandled rejection on failed submit; un-debounced search | `TaskForm.tsx`, `TaskFilters.tsx` |
| `AUD-VOICE-02` | `LOW` | Mute button hidden before first assistant reply | `VoiceControls.tsx` |
| `AUD-ARCH-03` | `LOW` | Empty future-phase scaffolding directories in `src/` | `src/features/*`, `src/server/*`, `src/agent/*` |

---

## 15. Missing or Incomplete Capabilities

1. **Authentication & Multi-User Isolation (`AUD-SEC-02`):** `getCurrentUserId()` returns `"local-user"` (planned for Phase 4).
2. **Conversation Load Error Recovery UI (`AUD-HYBRID-03`):** No UI alert/retry on `detailQuery.error` or `conversationsQuery.error`.
3. **Persisted Confirmation Status in Conversation History (`AUD-HYBRID-04`):** `ConfirmationCard` does not hydrate resolved status on reload.
4. **Live Browser & Hardware Voice Verification (`AUD-VOICE-02`, `AUD-AGENT-04`):** Live mic/TTS hardware and live multi-turn Gemini tool-selection accuracy were not executed in this audit.

---

## 16. Existing Features That Are Already Complete

- **Classic TODO (`FR-TASK-001`–`010`, `FR-UI-001`–`007`):** Create, list, edit, delete (with modal confirmation), complete/reopen, search, filter, sort, priority, due dates, overdue detection, loading/empty/error states.
- **Shared Architecture & Layer Boundaries:** ESLint-enforced modular monolith; single `TaskService` + `TaskRepository` + PostgreSQL schema.
- **Agentic Core:** Provider-neutral `ModelProviderFactory` + `GeminiProviderAdapter`, 7 Zod-validated tools, `runAgent` bounded execution, `pending_actions` confirmation service, `tool_call_logs` + `TracePanel`, `AgentToggleControl`, and `ConversationSidebar` (create/rename/delete).
- **Multilingual Voice Core:** `VoiceProviderRegistryFactory` + `GeminiVoiceAdapter`, `VoiceService` (zero audio retention, redacted logs), pre-buffer MIME/size validation, `VoiceControls` + `useVoiceSession` (English, Hindi, Hinglish, Marathi; Web Speech + Gemini fallback; Gemini TTS + `SpeechSynthesis` fallback).

---

## 17. Recommended Remediation Roadmap

### P0 — Critical Defects and Blockers
- *None identified for single-user Core TODO + Agent.*

### P1 — Core Functionality & API Consistency Gaps
- **Item P1-1 (`AUD-AGENT-03`):** Add shared `parseJsonBody` helper in `src/server/api/response.ts` and apply to `/api/chat`, `/api/agent/settings`, `/api/conversations/[id]`, and `/api/voice/synthesize`.
  - *Why it matters:* Prevents `500 INTERNAL` on malformed JSON client requests.
  - *Dependencies:* None.
  - *Verification:* Unit/route tests sending invalid JSON expect `400 VALIDATION_ERROR`.
- **Item P1-2 (`AUD-HYBRID-03`, `AUD-HYBRID-04`):** Add error/retry UI for `detailQuery.error` & `conversationsQuery.error` in `ChatPanel`, and hydrate resolved `pending_actions` status on conversation reload.
  - *Why it matters:* Completes Journey 5 failure recovery and prevents confusing confirmation state on reload.
  - *Dependencies:* None.
  - *Verification:* Component tests mocking `detailQuery` error and reloaded `CONFIRMED`/`CANCELLED` confirmations.

### P2 — Agent Reliability & Voice Improvements
- **Item P2-1 (`AUD-AGENT-04`, `AUD-TEST-02`):** Run a manual or scripted live Gemini evaluation across the 9 core natural-language task intents + Hindi/Hinglish/Marathi voice queries.
  - *Why it matters:* Establishes real-world LLM tool-selection accuracy beyond mocked evals.
  - *Dependencies:* Valid Gemini API quota.
  - *Verification:* Recorded live eval pass rate and latency report.
- **Item P2-2 (`AUD-VOICE-02`):** Always expose Mute/Unmute in `VoiceControls` when voice controls are active.
  - *Why it matters:* Lets users pre-mute before the first spoken reply.
  - *Dependencies:* None.
  - *Verification:* Component test in `tests/unit/components/voice-ui.test.tsx`.

### P3 — UI/UX and Usability Improvements
- **Item P3-1 (`AUD-HYBRID-02`, `AUD-UI-01`, `AUD-CLASSIC-02`):** Hide `ChatPanel` "Manual Tasks" button on `lg:` viewports (`lg:hidden`); add focus trap + focus restoration to `Dialog`; wrap `TaskForm.handleSubmit` mutation calls in `try/catch` and debounce `TaskFilters` search input.
  - *Why it matters:* Eliminates desktop button no-op, improves keyboard accessibility, and prevents unhandled rejections / excessive search requests.
  - *Dependencies:* None.
  - *Verification:* Component tests + keyboard Tab/Escape manual check.

### P4 — Final Regression and Product Acceptance
- **Item P4-1 (`AUD-TEST-03`):** Execute full `test:integration` (`nudge_test`), `test:e2e` (Playwright), and `test:live` (Gemini smoke) after P1–P3 fixes, and obtain Product Owner sign-off before Phase 4 (Auth & Deployment) or Phase 9.

---

## 18. Dependency and Risk Analysis

- **External AI Provider Risk:** Google Gemini model deprecations (e.g., `gemini-2.5-flash` vs `gemini-3.5-flash-lite`) and rate limits are mitigated by `AI_MODEL` / `AI_TRANSCRIPTION_MODEL` / `AI_TTS_MODEL` env overrides and `ModelProviderFactory` / `VoiceProviderRegistryFactory`.
- **Browser Speech API Variance:** Web Speech API and `SpeechSynthesis` voice availability vary by browser and OS (especially for `hi-IN` and `mr-IN`). Mitigated by `MediaRecorder` + Gemini transcription fallback and Gemini TTS primary synthesis.
- **Single-User Identity:** `DEFAULT_LOCAL_USER_ID` is safe for local single-user use, but must be replaced with authenticated session resolution before public multi-user hosting.

---

## 19. Test Execution Summary

Executed in this audit session (2026-12-16):
- `npm.cmd run format:check`: **PASS**
- `npm.cmd run lint`: **PASS**
- `npm.cmd run typecheck`: **PASS**
- `npm.cmd run test`: **PASS** (19 files, 64 tests)
- `npm.cmd run test:evals`: **PASS** (2 files, 2 tests — 32 agent cases + 6 voice cases, mocked)
- `npm.cmd run build`: **PASS** (Next.js 15.5.29 production build)
- `npm.cmd run test:integration`: **NOT RUN** (preserved DB state)
- `npm.cmd run test:e2e`: **NOT RUN** (writes to `public` via `localhost:3000`)
- `npm.cmd run test:live`: **NOT RUN** (consumes external Gemini quota)

---

## 20. Explicitly Unverified Areas

1. Live Gemini multi-turn tool-selection accuracy (`AUD-AGENT-04`).
2. Live browser microphone capture (`Web Speech` + `MediaRecorder`), speaker playback, and Hindi/Hinglish/Marathi accent accuracy in this session.
3. Live PostgreSQL integration & Playwright E2E execution during this audit (`NOT RUN` to preserve database state).

---

## 21. Product Owner Decisions Required

1. Approve remediation of **P1–P3** items from this audit (or accept as known minor issues) before closing Phase 3.
2. Confirm next phase priority: **Phase 4 (Auth & Deployment)** vs **Phase 9 (Projects, Goals & Milestones, pending `P9-D03`)**.

---

## 22. Final Recommendation

**Approve Nudge's Core Classic TODO + Agentic TODO + Voice architecture as functionally complete for single-user use**, and authorize a small, targeted **P1–P3 polish pass** (JSON error handling, conversation-load error UI, reloaded confirmation hydration, desktop button `lg:hidden`, `Dialog` focus trap, and `TaskForm` try/catch) followed by a full regression run (`P4`) before moving to Phase 4 or Phase 9.

---

## 23. Final Remediation & Acceptance Addendum (2026-12-16)

All approved P1–P3 findings from this audit (plus `AUD-AGENT-04` via `NUDGE_LIVE_GEMINI_AGENT_ACCURACY_REPORT.md`) have been remediated and verified:
- `AUD-AGENT-03` (**PASS**): Shared `parseJsonBody()` in `src/server/api/response.ts` applied to `/api/chat`, `/api/agent/settings`, `/api/conversations/[id]`, `/api/voice/synthesize`, `/api/voice/transcribe`, `/api/tasks`, and `/api/tasks/[id]`.
- `AUD-AGENT-04` (**PASS**): `createTaskToolSchema` boundary fix in `src/agent/tools/create-task.ts` + live Gemini `9/9 (100%)` retest.
- `AUD-HYBRID-03` (**PASS**): Accessible `role="alert"` error + Retry UI for `conversationsQuery` (`ConversationSidebar.tsx`) and `detailQuery` (`ChatPanel.tsx`).
- `AUD-HYBRID-04` (**PASS**): `GET /api/conversations/[id]` returns persisted `confirmations` (`PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED`) hydrated by `ConfirmationCard.tsx` while preserving authoritative backend enforcement.
- `AUD-VOICE-02` (**PASS**): Mute/Unmute button always exposed in `VoiceControls.tsx` even before the first assistant reply.
- `AUD-HYBRID-02` (**PASS**): `lg:hidden` added to the "Manual Tasks" header button in `ChatPanel.tsx`.
- `AUD-UI-01` (**PASS**): `Dialog` (`src/components/ui/dialog.tsx`) now traps `Tab`/`Shift+Tab` focus and restores focus on close.
- `AUD-CLASSIC-02` (**PASS**): `TaskForm.handleSubmit` catches rejected mutations and guards against duplicate submits; `TasksWorkspace` debounces `filters.q` by 250ms.
- **Verification:** `format:check`, `lint`, `typecheck`, `test` (19 files, 70 tests), `test:evals` (2 files, 2 tests), `test:integration` (5 files, 8 tests on `nudge_test`), and `build` all **PASS**. Playwright E2E (`test:e2e`) was `NOT RUN` because `localhost:3000` is not isolated from `public` without PO-approved E2E DB isolation. See `docs/audits/NUDGE_CORE_PRODUCT_FINAL_ACCEPTANCE_REPORT.md`.
