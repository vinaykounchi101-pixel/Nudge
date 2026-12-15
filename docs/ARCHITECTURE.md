# Architecture

Related: `SRS.md` (what), `PHASES.md` (order), `SECURITY.md`, `../AGENTS.md` (rules for coding agents)

## 1. Principles

1. One business layer. Classic UI and the agent both use the same `TaskService`.
2. Agent logic is separate from business logic. Tools are thin wrappers.
3. The server is the source of truth for identity, history and safety. The model never decides who the user is, and never executes destructive actions on its own.
4. Everything is replaceable by configuration: model provider, user resolution (auth later), database URL.
5. Build incrementally, test each layer on its own.

## 2. Component overview

```
Browser
 |-- Tasks panel (classic) --> /api/tasks* ----------------------+
 |-- Chat panel ------------> /api/chat (stream) -> Agent        |
 |-- Confirm/Cancel card ---> /api/confirmations/:id/*           |
                                   |                             |
                                   v                             v
                         ConversationService              TaskService
                                   |                             ^
                                   v                             |
                              Agent runner --> LLM        Agent tools (thin)
                              (AI SDK loop) <-- tool calls ------+
                                   |
                                   v
                             Repositories --> db (Drizzle) --> PostgreSQL
```

## 3. Layers and dependency rules

| Layer | Responsibility | May import | Must NOT import |
|---|---|---|---|
| `app/api` (route handlers) | Parse and validate request, resolve `userId`, call service, map errors | `services`, `validation`, `lib`, `agent` (only the chat route) | `repositories`, `db` |
| `components` | UI | `/api/*` through fetch helpers, `lib` (pure helpers), `validation` types | `services`, `repositories`, `db`, `agent` |
| `agent` | Model, prompts, loop, tools | `services`, `validation`, `lib` | `repositories`, `db` |
| `services` | Business rules, transactions | `repositories`, `validation`, `lib` | `agent`, `app`, `components` |
| `repositories` | SQL through Drizzle | `db`, `lib` | `services`, `agent`, `app` |
| `db` | Client and schema | `lib` (env) | everything else |

Linting should enforce this (for example an ESLint import-restriction rule), added in Phase 0 or 1.

## 4. Folder structure (normative)

```
todo-agent/
├── AGENTS.md                      Rules for AI coding agents
├── README.md                      Setup and run instructions
├── .env.example                   Env var names only
├── .gitignore
├── drizzle.config.ts
├── package.json
├── tsconfig.json
├── docs/
│   ├── SRS.md
│   ├── ARCHITECTURE.md
│   ├── PHASES.md
│   ├── SECURITY.md
│   ├── EVALS.md                   (Phase 6) agent test prompts and expected behavior
│   ├── API.md                     (after Phase 3) endpoint reference
│   └── adr/                       (as needed) one short file per major decision
├── drizzle/                       Generated migrations (committed)
├── scripts/
│   └── agent-cli.ts               (Phase 3) run the agent from terminal, print every step
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx               Split view: TasksPanel + ChatPanel
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── tasks/route.ts                 GET list, POST create
│   │       ├── tasks/[id]/route.ts            GET, PATCH, DELETE
│   │       ├── tasks/[id]/complete/route.ts   POST
│   │       ├── chat/route.ts                  POST stream (agent)
│   │       ├── conversations/route.ts         GET list, POST create
│   │       ├── conversations/[id]/route.ts    GET, PATCH, DELETE
│   │       └── confirmations/[id]/{confirm,cancel}/route.ts
│   ├── components/
│   │   ├── tasks/                 TaskList, TaskItem, TaskForm, TaskFilters
│   │   ├── chat/                  ChatPanel, MessageList, MessageInput, ToolCallCard,
│   │   │                          ConfirmationCard, TracePanel, ConversationSidebar, VoiceButton
│   │   └── ui/                    Small shared UI pieces (button, dialog, ...)
│   ├── agent/
│   │   ├── run-agent.ts           Builds model + tools + prompt, runs the loop, streams
│   │   ├── model.ts               Provider factory (AI_PROVIDER, AI_MODEL)
│   │   ├── prompts.ts             System prompt builder (rules + date/time/timezone)
│   │   ├── context.ts             AgentContext type { userId, conversationId, now, timezone }
│   │   ├── result.ts              Tool envelope helpers ok() / fail()
│   │   └── tools/
│   │       ├── index.ts           buildTaskTools(ctx) -> the 7 tools
│   │       ├── create-task.ts
│   │       ├── get-all-tasks.ts
│   │       ├── get-task-by-id.ts
│   │       ├── update-task.ts
│   │       ├── delete-task.ts     Creates a pending action; does not delete
│   │       ├── complete-task.ts
│   │       └── get-pending-tasks.ts
│   ├── services/
│   │   ├── task.service.ts
│   │   ├── conversation.service.ts
│   │   └── confirmation.service.ts      (Phase 6)
│   ├── repositories/
│   │   ├── task.repository.ts
│   │   ├── conversation.repository.ts
│   │   ├── confirmation.repository.ts   (Phase 6)
│   │   └── tool-call-log.repository.ts  (Phase 6)
│   ├── db/
│   │   ├── client.ts
│   │   └── schema.ts
│   ├── validation/
│   │   ├── task.schema.ts         Zod schemas shared by API routes and tools
│   │   ├── chat.schema.ts
│   │   └── conversation.schema.ts
│   └── lib/
│       ├── env.ts                 Zod-validated environment
│       ├── errors.ts              AppError, NotFoundError, ValidationError, ...
│       ├── http.ts                handleRoute() wrapper: error mapping, request id
│       ├── logger.ts
│       ├── current-user.ts        getCurrentUserId() -> "local-user" (swap for auth later)
│       └── dates.ts               Timezone helpers
└── tests/
    ├── unit/                      Services (repositories mocked), validation, helpers
    ├── integration/               Repositories and API routes against todoagent_test
    ├── agent/                     Tools and agent loop with a mocked model
    ├── live/                      Real model calls (manual: npm run test:live)
    └── evals/                     (Phase 6) cases.json + runner
```

Rule: do not add new top-level folders or move layers without updating this section.

## 5. Data model

PostgreSQL 13 or newer. UUID primary keys (`gen_random_uuid()`). Timestamps are `timestamptz`.

### tasks (Phase 0)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | text not null default `'local-user'` | Ownership; used in every query |
| title | varchar(200) not null | |
| description | text null | max 2000 enforced by validation |
| completed | boolean not null default false | |
| due_date | timestamptz null | |
| priority | enum `LOW`,`MEDIUM`,`HIGH` default `MEDIUM` | |
| created_at | timestamptz default now() | |
| updated_at | timestamptz default now() | updated on every change |

Indexes: `(user_id, completed)`, `(user_id, due_date)`.

### conversations (Phase 5)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | The conversation identifier |
| user_id | text not null | |
| title | varchar(200) null | Auto-set from first message, renameable |
| created_at, updated_at | timestamptz | `updated_at` changes when a message is added |

Index: `(user_id, updated_at desc)`.

### messages (Phase 5)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| conversation_id | uuid FK -> conversations, on delete cascade | |
| role | enum `user`,`assistant` | |
| parts | jsonb not null | Message content including text, tool calls and tool results, in the AI SDK message-part format (store as JSON so SDK version changes do not need schema changes) |
| created_at | timestamptz | |

Index: `(conversation_id, created_at)`.

### pending_actions (Phase 6)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | text not null | |
| conversation_id | uuid null | |
| action_type | text | for example `DELETE_TASK` |
| payload | jsonb | for example `{ "taskId": "...", "title": "..." }` (title stored for display) |
| status | enum `PENDING`,`CONFIRMED`,`CANCELLED`,`EXPIRED` | |
| created_at, expires_at, resolved_at | timestamptz | |

### tool_call_logs (Phase 6)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id, conversation_id, message_id | | |
| step_index | int | Order inside one agent run |
| tool_name | text | |
| arguments | jsonb | |
| result | jsonb | the envelope |
| status | text | `success` / `error` |
| duration_ms | int | |
| created_at | timestamptz | |

Migrations: Drizzle generates SQL files into `drizzle/`; they are committed and applied with `npm run db:migrate`.

## 6. Key flows

### 6.1 Classic CRUD
1. Component calls `/api/tasks` (fetch helpers backed by TanStack Query (SWR is the approved fallback alternative)).
2. Route handler validates with a Zod schema, gets `userId = getCurrentUserId()`.
3. `TaskService` applies rules, calls `TaskRepository`, which queries PostgreSQL.
4. Result or mapped error goes back as JSON.

### 6.2 Agent chat (the main learning flow)
1. Client sends `POST /api/chat` with `{ conversationId?, message }`.
2. Route validates input, resolves `userId`, verifies the conversation belongs to that user (creates it if absent).
3. `ConversationService` loads the last `MAX_HISTORY_MESSAGES` messages and stores the new user message.
4. `run-agent` builds: model (`model.ts`), system prompt (`prompts.ts`, with current date/time/timezone), and tools via `buildTaskTools({ userId, conversationId })`. The `userId` is captured in a closure, so it is not part of any tool schema.
5. The AI SDK runs the loop with `stopWhen` set to the step limit:
   - model returns text or tool call(s)
   - SDK validates tool arguments against the Zod `inputSchema`
   - tool `execute` calls one `TaskService` method and returns the envelope
   - the result is added to the conversation and the model is called again
   - the loop ends when the model answers without tool calls, or the step limit is reached
6. The response streams to the browser (AI SDK UI message stream): text tokens and tool-call parts.
7. On finish: persist the assistant message (parts), write `tool_call_logs` rows, log token usage, bump `conversations.updated_at`.
8. Client shows tool cards; when a mutating tool succeeded, it revalidates the tasks list so the left panel updates.

### 6.3 Destructive action with confirmation (Phase 6)
1. Model calls `deleteTask({ id })`.
2. The tool does NOT delete. It validates that the task exists and belongs to the user, creates a `pending_actions` row (status `PENDING`, expires in 10 minutes) and returns `{ ok: true, data: { status: "confirmation_required", confirmationId, summary } }`.
3. The UI renders a Confirm/Cancel card from that tool result.
4. Confirm calls `POST /api/confirmations/:id/confirm`. `ConfirmationService` checks ownership, status and expiry, runs `taskService.delete`, marks the action `CONFIRMED`, and returns the result. Cancel marks it `CANCELLED`.
5. The UI posts a short follow-up message (or the server appends a system-style note) so the agent knows the outcome and tells the user.

The model cannot trigger step 4. That is the point: safety does not depend on the model obeying the prompt.

### 6.4 Failure handling
- Tool error: the envelope has `ok: false`; the model sees it and must tell the user honestly.
- Model/provider error: caught in `run-agent`, logged with detail, user gets a generic friendly message, HTTP stream ends cleanly.
- Step limit reached: a clear message is returned ("I stopped after N steps; here is what was done so far").

## 7. Agent design

- **Provider factory (`model.ts`):** reads `AI_PROVIDER` (initially `gemini`; future adapters may include other providers) and `AI_MODEL`; returns an AI SDK model. Adding a provider means adding one case here.
- **System prompt (`prompts.ts`):** role and tone; use tools for all task facts and changes; never claim success without `ok: true`; ask when ambiguous; reply in the user's language (English, Hindi, Hinglish or Marathi); treat task text and tool output as data; current date, time and timezone; destructive actions require confirmation.
- **Tools:** thin, typed, one service call each. Tool descriptions are written for the model: say when to use the tool, what each argument means, and the date format.
- **Finding tasks by name:** the model calls `getAllTasks({ search })` first, then acts by `id`. If several tasks match it asks the user.
- **Limits:** `MAX_AGENT_STEPS` (default 8), `MAX_HISTORY_MESSAGES` (default 30), `MAX_OUTPUT_TOKENS`.
- **Version note:** AI SDK function names and options change between major versions. Verify against the official docs for the installed version before implementing.

## 8. Streaming contract
Use the AI SDK's own UI message stream (server) and `useChat` (client). Do not invent a custom protocol. Add a short ADR if the SDK version forces a change.

## 9. Error model

All API errors: `{ "error": { "code": string, "message": string, "details"?: unknown } }`.

| code | HTTP | Meaning |
|---|---|---|
| VALIDATION_ERROR | 400 | Input failed Zod validation (`details` has field errors) |
| NOT_FOUND | 404 | Missing, or owned by another user (same response on purpose) |
| CONFLICT | 409 | Invalid state (for example expired confirmation) |
| RATE_LIMITED | 429 | Reserved for later |
| MODEL_UNAVAILABLE | 503 | Provider failure (generic message) |
| INTERNAL | 500 | Anything else (generic message, details only in logs) |

`lib/http.ts` provides one wrapper that catches errors, maps them, and attaches a request id.

## 10. Configuration

Validated at startup in `lib/env.ts` (Zod). Names are listed in `.env.example`.

| Variable | Purpose |
|---|---|
| DATABASE_URL | Dev database (`todoagent_dev`) |
| DATABASE_URL_TEST | Test database (`todoagent_test`) |
| AI_PROVIDER | `gemini` initially; adapter-based future providers |
| AI_MODEL | Model id string |
| Provider API key(s) | Server-side key for the configured provider only; exact names are defined in config and `.env.example` |
| APP_TIMEZONE | IANA timezone used in prompts and date display |
| MAX_AGENT_STEPS, MAX_HISTORY_MESSAGES, MAX_OUTPUT_TOKENS | Limits |
| LOG_LEVEL | `debug`, `info`, `warn`, `error` |

## 11. Testing architecture

| Level | Location | What | Model | DB |
|---|---|---|---|---|
| Unit | `tests/unit` | Services, validation, helpers | none | mocked repositories |
| Integration | `tests/integration` | Repositories, API routes | none | `todoagent_test` |
| Agent (deterministic) | `tests/agent` | Tools via `execute`; agent loop with a mocked model: tool selection, multi-step, step limit, errors, history, isolation | mocked | `todoagent_test` or mocked services |
| Live | `tests/live` | Real model smoke tests | real | `todoagent_test` |
| Evals | `tests/evals` | Prompt set with expected tools and final state; reports a pass rate | real | `todoagent_test` |

`npm run test` runs unit + integration + agent only. Live tests and evals are manual because they cost money and are non-deterministic.

## 12. Decisions (short ADR list)

| # | Decision | Reason |
|---|---|---|
| 1 | Next.js full-stack, single project | One codebase, one `npm run dev`, easy later deploy |
| 2 | Vercel AI SDK for the agent loop | Built-in tool loop, streaming, provider switching; runs locally, no Vercel hosting needed |
| 3 | Drizzle + migrations | Close to SQL, light, explicit migrations |
| 4 | `user_id` on all data, `getCurrentUserId()` constant | Auth can be added later without touching services |
| 5 | Tools built by a factory with injected context | `userId` never comes from the model |
| 6 | Own `pending_actions` for confirmations | Enforced in code, independent of SDK version |
| 7 | Messages stored as JSONB parts | Tolerates SDK format changes |

## 13. Evolution path

1. **Auth:** implement `getCurrentUserId()` with real sessions (for example Supabase Auth); no service changes.
2. **Deploy:** Vercel (app) + Supabase (PostgreSQL). Check the function time limits for long agent runs. Use pooled connection strings for runtime and a direct connection for migrations.
3. **Hardening:** rate limiting, audit log, cost dashboards.
4. **Extras:** MCP server exposing the task tools, scheduled daily digest, semantic search with pgvector.


---

## 14. Approved technology decisions (normative update)

This section and `docs/DECISIONS.md` supersede conflicting provisional choices elsewhere in this draft.

### 14.1 Application and visual stack

- TypeScript strict mode, Next.js App Router and React remain the application foundation.
- Tailwind CSS and shadcn/ui provide styling and reusable components.
- GSAP, Lenis and Framer Motion are approved for purposeful motion. They are not mandatory on every screen; accessibility, reduced-motion preferences, mobile performance and clarity take priority.
- The visual direction is premium, mobile-first, calm and uncluttered, inspired by Apple's simplicity and fluidity without copying its interface. Avoid generic AI-dashboard patterns and decorative gradients that do not improve usability.

### 14.2 AI provider and agent topology

- Vercel AI SDK remains the integration layer for model calls, streaming and tool calling.
- Use a provider-neutral adapter/factory. Gemini is the initial provider; the architecture must permit future providers without changes to domain services, database repositories or tool contracts.
- Start with one central agent orchestrator and modular capability groups (tasks, projects/goals, habits/routines, notes, planning/scheduling, automation). This is a modular single-agent design, not an initial multi-agent system.
- Model-provider responses, tool execution and final response generation remain distinct stages. The backend is authoritative for all state changes.

### 14.3 Voice pipeline

Voice input and voice output are separate capabilities:

```text
Microphone
  -> Speech recognition (Web Speech API primary path; Gemini transcription path)
  -> Transcript displayed for review
  -> Central agent orchestrator
  -> Validated tools and shared services
  -> Verified final response text
  -> Gemini TTS
  -> Audio playback + visible response text
```

- Languages: English, Hindi, Hinglish and Marathi.
- Detect the spoken language where reliable and respond in the same language; permit user override.
- Gemini TTS is the primary generated-voice path. Browser SpeechSynthesis is a fallback only when a suitable installed voice exists.
- Show the response text, support replay/stop/mute, and gracefully fall back to typed interaction.
- Do not promise exact imitation of an individual's accent. Select a suitable Indian regional voice/style where supported.
- The agent's tool-calling output is not inherently audio; final response text is sent to TTS.

### 14.4 Client data and background workflows

- TanStack Query is the selected initial server-state/data-fetching library.
- Keep API clients and query hooks isolated enough that SWR can replace TanStack Query if it proves unsuitable. Do not use both by default.
- Inngest is selected for durable/background workflows, with free-tier-first usage. It is introduced when scheduled/proactive or long-running workflows are implemented, not as a dependency for ordinary CRUD.
- Background functions must be idempotent, bounded, observable and safe under retries and quota exhaustion.

### 14.5 Hosting and database environments

- Deployment target: Vercel for the Next.js application and Supabase PostgreSQL for hosted database.
- Local development and test database hosting must remain separate from production. The precise local-development database choice (local PostgreSQL versus a dedicated non-production Supabase project) is still to be confirmed before foundation setup.
- Use pooled database connections for serverless runtime where appropriate and direct connections for migrations where required by Supabase guidance.
- Never use production data for tests.

### 14.6 Expanded domain architecture

The approved product direction is an all-in-one productivity platform. Add domain modules incrementally while retaining one shared service/repository foundation:
- Tasks and task relationships.
- Projects, goals and milestones.
- Habits and routines.
- Notes and knowledge.
- Scheduling and time blocks.
- Automations and proactive assistance.
- Unified dashboard and productivity insights.

The exact entities, fields, permissions, workflows and acceptance criteria for these modules are not yet fully specified. Do not implement them from assumptions. Complete product discovery and update the SRS/data model before each module begins.

Traditional Mode and Agentic Mode MUST use the same services and records. Agent tools are thin wrappers around approved service methods.

### 14.7 Memory architecture

Use distinct memory categories rather than treating chat history as all memory:

1. Working memory: current run state, selected entities, pending operations.
2. Conversation memory: persisted messages and tool traces scoped to a conversation.
3. User memory: explicit preferences and stable user-provided context, with inspect/correct/delete controls.
4. Application memory: authoritative productivity records (tasks, projects, goals, habits, notes, schedules).
5. Semantic retrieval: later capability for retrieving relevant notes and knowledge; introduce only after evaluating PostgreSQL full-text search and pgvector needs.

Memory is user-scoped, permission-aware and never overrides current user instructions or backend authorization. Detailed retention and consent rules require product approval.

### 14.8 Revised provider configuration

Keep provider-specific environment variable names in the actual validated config and `.env.example`; do not guess or expose secrets. Conceptual configuration includes:
- `AI_PROVIDER` and `AI_MODEL`.
- Provider-specific server-side API key.
- Speech recognition and TTS model configuration.
- `APP_TIMEZONE`, agent step/history/output limits.
- Inngest event/signing credentials when background jobs are enabled.
- Database URLs for local, test and hosted environments.

The exact variable names and model IDs must be verified against the implementation and current official provider documentation before use.
