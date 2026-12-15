# Tool Execution Flow — Nudge

1. **Construction:** Tools are instantiated per request with server-side `AgentContext` (`userId` captured in closure). `userId` is never in any tool's Zod schema.
2. **Validation:** Tool arguments are validated by Zod before execution. Invalid arguments return `{ ok: false, error: { code: "VALIDATION_ERROR", message } }`.
3. **Execution:** Each tool calls **exactly one** `src/server/services/*` method. Tools never import repositories or `db`.
4. **Envelope:** Every tool returns `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
5. **Destructive Actions:** Tools like `deleteTask` never delete directly; they create a `pending_actions` record and return `confirmation_required`. Execution occurs only when the user confirms via the UI endpoint.
6. **Honesty & Tracing:** Every tool call is logged (`tool_call_logs` in Phase 6). The agent must never claim success when `ok` is `false`.
