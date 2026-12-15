# Data Flow — Nudge

## 1. Traditional Mode Flow

1. A feature component or hook in `src/features/*` sends a request to `/api/<resource>`.
2. The route handler in `src/app/api/*` wraps execution in `handleRoute()`.
3. Input is validated with a shared Zod schema (`src/lib/validation` or `src/features/*/schemas`).
4. `userId` is resolved server-side via `getCurrentUserId()` (never from request body/params).
5. The route calls a method on `src/server/services/*`.
6. The service enforces business rules and calls `src/server/repositories/*`.
7. The repository executes parameterized Drizzle queries against PostgreSQL (`src/lib/db`) scoped by `user_id`.
8. The result (or mapped `AppError`) is returned as structured JSON.

## 2. Agentic Mode Flow

1. Client sends a user message (or reviewed voice transcript) to `POST /api/chat`.
2. Route validates input, resolves `userId` server-side, and loads bounded conversation history.
3. The central orchestrator (`src/agent/core/orchestrator`) builds:
   - The configured model via `src/agent/providers` (Gemini initially)
   - System prompt with current date, time, and `APP_TIMEZONE`
   - Thin tools bound with server-injected `AgentContext` (`userId`, `conversationId`)
4. Within `MAX_AGENT_STEPS`, the Vercel AI SDK runs the tool loop:
   - Model selects tool(s) and arguments
   - Arguments are validated with Zod
   - Tool calls one `src/server/services/*` method and returns `{ ok: true, data } | { ok: false, error }`
5. Destructive actions (e.g., deletion) create a `pending_actions` record and return `confirmation_required`; execution happens only when the user clicks Confirm via a dedicated API endpoint.
6. The verified response streams to the UI; if voice output is enabled, final verified text is passed to Gemini TTS.
