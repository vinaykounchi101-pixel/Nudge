# Nudge — Technical Reference

**Last Updated:** 2026-12-16  
**Framework:** Next.js `15.5.29` (App Router) + React `19.3.1` + TypeScript `5.9.3` (strict, `noUncheckedIndexedAccess`)  
**Styling:** Tailwind CSS `4.3.5` + shadcn/ui (`components.json`)  
**AI SDK:** `ai` `7.1.7` + `@ai-sdk/google` `4.0.141` + `@ai-sdk/react` `4.0.203`

## Architecture & Layer Boundaries
Enforced via `eslint.config.mjs` (`no-restricted-imports`):
- `src/app/api/*` → `src/server/services/*` (and `@/agent/run-agent` for `/api/chat`) → `src/server/repositories/*` → `src/lib/db/*` (only `/api/health` is exempt to call `checkDatabaseHealth()`).
- `src/agent/tools/*` → `src/server/services/*` only (never repositories or `db`).
- `src/components/*` & `src/features/*` → `/api/*` only.

## Classic TODO (Phase 1)
- **Validation (`src/validation/task.schema.ts`):** `createTaskSchema`, `updateTaskSchema`, `listTasksQuerySchema`, `taskIdParamSchema`.
- **Service & Repo:** `TaskService` + `TaskRepository` scoped by `userId` and targeting `nudge_test` in `NODE_ENV === "test"`.
- **UI (`src/features/tasks/`):** `TasksWorkspace` (supports `embedded` prop inside `HybridWorkspace`), `TaskFilters`, `TaskList`, `TaskItem`, `TaskForm`, `DeleteTaskDialog`.

## Agentic AI Architecture (Phase 2)
- **Provider Abstraction (`src/agent/providers/`):** `ModelProviderFactory` (`ProviderRegistryFactory`) decouples orchestration from provider SDKs. `GeminiProviderAdapter` reads `GOOGLE_GENERATIVE_AI_API_KEY ?? GEMINI_API_KEY` and `AI_MODEL` (default `gemini-2.5-flash`; live-verified with `gemini-3.5-flash-lite`) via `getServerEnv()` (which normalizes empty-string optional AI env vars to `undefined`) and classifies 429/timeout/auth/provider errors safely.
- **Tools (`src/agent/tools/`):** 7 approved tools (`createTask`, `getAllTasks`, `getTaskById`, `updateTask`, `deleteTask`, `completeTask`, `getPendingTasks`) built via `buildTaskTools(ctx)` with `userId` bound in closure, Zod input validation, and `{ ok: true, data } | { ok: false, error }` envelopes. `deleteTask` creates a `pending_actions` row via `ConfirmationService` and never deletes directly.
- **Orchestrator (`src/agent/run-agent.ts`):** Enforces `agentSettingsService.assertEnabled(userId)`, manages isolated conversation history (`MAX_HISTORY_MESSAGES`), runs `streamText` with `stepCountIs(MAX_AGENT_STEPS)`, `maxOutputTokens`, `maxRetries`, and `AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS)`, streams AI SDK UI message stream, and persists assistant parts + `tool_call_logs`.
- **Agent UI (`src/features/agent/`):** `HybridWorkspace` (desktop split view + mobile tabs + "Focus Manual Tasks" toggle), `AgentToggleControl` (`role="switch"` backed by `/api/agent/settings`), `ChatPanel` (`useChat` + `DefaultChatTransport`), `ConversationSidebar`, `ToolCallCard`, `ConfirmationCard`, and `TracePanel`.

## Database & Schema Isolation (Supabase PostgreSQL 17.12, Port 6543)
- **Tables (`public` & `nudge_test`):** `tasks`, `agent_settings`, `conversations`, `messages` (cascade delete), `pending_actions`, `tool_call_logs`.
- **Migrations:** `0000_clumsy_prism.sql`, `0001_concerned_vin_gonzales.sql` applied to both `public` (`db:migrate`) and `nudge_test` (`db:migrate:test`).

## Verified Quality Gates (2026-12-16)
- `npm.cmd run format:check`, `npm.cmd run lint`, `npm.cmd run typecheck`: **PASS**
- `npm.cmd run test`: **PASS** (16 files, 50 tests)
- `npm.cmd run test:evals`: **PASS** (32 eval cases: >= 90% overall, 100% safety/isolation)
- `npm.cmd run test:integration`: **PASS** (4 files, 6 tests against `nudge_test`)
- `node --env-file-if-exists=.env --env-file-if-exists=.env.local ./node_modules/vitest/vitest.mjs run tests/live`: **PASS** (1 file, 3 tests against `gemini:gemini-3.5-flash-lite` and `nudge_test`)
- `npx.cmd playwright test`: **PASS** (2 Chromium E2E tests: `tasks.spec.ts` + `agent.spec.ts`)
- `npm.cmd run build`: **PASS**
