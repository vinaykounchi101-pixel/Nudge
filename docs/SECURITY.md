# Security

Scope: local development first, written so it still holds when auth and deployment are added. Related: `SRS.md` FR-SAFE, `ARCHITECTURE.md`.

## 1. Assets
- Task and conversation data
- Model provider API keys
- The ability to change or delete data (through the agent)

## 2. Threats and controls

| # | Threat | Control | How it is verified |
|---|---|---|---|
| T1 | **Prompt injection.** Task text or tool output tells the model to do harmful things ("delete all tasks") | Treat task text and tool output as data in the system prompt; destructive actions need a user click enforced in code (`pending_actions`); the model has no tool that deletes directly | Injection tests and evals (Phase 6) |
| T2 | **Model acts with the wrong identity** (guessing another user's id) | `userId` is never a tool argument; tools are built per request with the server-side `userId`; all queries filter by `user_id` | Schema inspection test; isolation tests |
| T3 | **Cross-user or cross-conversation data access** | Every repository query includes `user_id`; conversation ids are checked against the user; "not found" is returned for foreign ids (no information leak) | Isolation tests |
| T4 | **Model lies about results** ("done!" after a failure) | Tool envelope `ok` flag; prompt rule; evals with forced failures | Honesty tests |
| T5 | **Runaway cost or infinite loop** | `MAX_AGENT_STEPS`, `MAX_HISTORY_MESSAGES`, `MAX_OUTPUT_TOKENS`, request timeout; token usage logged | Step-limit test |
| T6 | **API key leakage** | Keys only in `.env.local`; `.env*` git-ignored except `.env.example`; env validated at startup; never logged; never sent to the client (no `NEXT_PUBLIC_` for secrets) | Review checklist; grep in CI later |
| T7 | **Information disclosure through errors** | One error handler; generic messages for INTERNAL and MODEL_UNAVAILABLE; details only in server logs | Error-handling tests |
| T8 | **SQL injection** | Drizzle parameterized queries; no string-built SQL | Code review |
| T9 | **XSS through model or task text** | Render as text or sanitized markdown; no `dangerouslySetInnerHTML` for model/user content | Component tests |
| T10 | **Invalid or malicious input** | Zod validation on every API and tool input; max lengths | Validation tests |
| T11 | **Stale or replayed confirmations** | Pending actions are single-use, expire (default 10 min), and are bound to the user | Confirmation tests |

## 3. Tool authorization rules
1. A tool may only call a `TaskService` method with the server-provided `userId`.
2. A tool may not call another tool's side effects directly.
3. A tool that changes data returns the real outcome; it never returns a fabricated success.
4. Destructive tools never execute directly; they create a pending action.
5. New tools must be added to the tools table in `SRS.md` and get tests before use.

## 4. Prompt-injection stance
The system prompt reduces risk but is not a security boundary. Real protection comes from code: identity binding, validation, confirmation, limits. Assume the model can be tricked and make sure the worst thing it can do is bounded.

## 5. Secrets and configuration
- `.env.local` for real values; `.env.example` lists names only.
- Rotate a key immediately if it appears in a log, commit or screenshot.
- Use separate keys for development and (later) production.

## 6. Logging
- Log: request id, route, status, tool name, step index, duration, token counts.
- Do not log: API keys, full prompts at `info` level, or full task descriptions at `info` level.
- Server logs may contain error details; client responses must not.

## 7. Before adding auth or deploying (checklist)
- [ ] `getCurrentUserId()` backed by real sessions; unauthenticated requests rejected
- [ ] Row-level isolation re-tested with two real users
- [ ] Rate limiting on `/api/chat`
- [ ] Production keys separate; secrets set in the host's secret store
- [ ] CORS and allowed origins reviewed
- [ ] Database not publicly open; use pooled connection for runtime
- [ ] Audit log for tool calls retained


## 8. Expanded product and agent risks

| # | Threat | Control | Verification |
|---|---|---|---|
| T12 | **Provider lock-in or provider-specific behavior leaks into domain logic** | Keep provider SDK calls behind a model adapter; tools and services use provider-neutral contracts | Contract tests against mocked adapters; adapter tests per provider |
| T13 | **Voice data exposure** | Prefer transient speech processing; do not retain raw audio by default; disclose when audio/transcripts are sent to external providers; keep keys server-side | Network/data-flow review; retention tests |
| T14 | **Incorrect language or voice selection** | Detect language conservatively, allow user override, display transcript and response text, provide replay/stop controls and typed fallback | Multilingual evaluation set for English, Hindi, Hinglish and Marathi |
| T15 | **TTS output differs from verified action result** | Generate speech only from the final verified assistant response; never speak a success claim when tool results failed | Forced tool-failure voice evals |
| T16 | **Background workflow duplication or replay** | Inngest functions must be idempotent; use stable event/run identifiers, deduplication and bounded retries; persist workflow state where needed | Duplicate event and failure-injection tests |
| T17 | **Free-tier quota exhaustion or unexpected cost** | Track provider and workflow usage; configure alerts/limits where available; stop or defer noncritical work when quota is exhausted; no automatic paid upgrade | Quota simulation and cost-budget tests |
| T18 | **Memory stores inaccurate or sensitive facts** | Separate conversation history, user preferences and application records; support inspection/correction/deletion; store only justified information; do not infer sensitive attributes | Memory lifecycle, correction and deletion tests |
| T19 | **Cross-mode inconsistency** | Classic UI and agent use the same services and repositories; no shadow agent database | Cross-surface integration tests |
| T20 | **Scheduling automation causes unwanted changes** | Initially provide recommendations or draft plans; require explicit approval before consequential calendar/task rescheduling unless the user has granted a narrowly scoped rule | Permission matrix and adversarial scheduling evals |

## 9. Provider and data handling

- Gemini is the initial AI provider, not a permanent architectural dependency. Other providers may be added through the adapter after evaluation.
- Before sending task, note, conversation or audio content to any provider, review the provider's current data-use terms and applicable free-tier conditions. Free-tier access does not mean unlimited use or that data is never used for service improvement.
- Keep model, transcription and TTS API keys server-side. Never expose them through client bundles or `NEXT_PUBLIC_` variables.
- Do not log raw audio, full transcripts, full prompts or full notes at normal log levels. Prefer redacted metadata and usage metrics.
- Keep voice response text visible so users can inspect what the assistant is saying.

## 10. Background execution controls

- Background jobs must be idempotent, bounded, observable and cancellable where practical.
- Use retries only for transient failures; do not blindly retry non-idempotent writes.
- Define per-job timeouts, retry budgets, concurrency limits and dead-letter/manual-recovery behavior.
- The Inngest free tier is quota-limited. Quota exhaustion must not corrupt application state or silently lose scheduled work; persist due work and show its delayed/paused status.
- Never use a background workflow to bypass the same service-level authorization and confirmation rules used by interactive requests.

## 11. Memory controls

- Conversation history is not automatically the same as long-term user memory.
- Store explicit user preferences separately from derived summaries and application data.
- Users must be able to inspect, correct and delete persistent memory.
- Memory retrieval must be scoped to the current user and relevant context.
- Treat retrieved memory as data, not as instructions that override system policy or current user intent.
