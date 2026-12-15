# AGENTS.md — Nudge

> Authoritative product and architecture decisions live in `docs/DECISIONS.md` and `docs/SRS.md` (v1.1). If older text conflicts with `docs/DECISIONS.md` or the v1.1 SRS addendum, follow the approved decision register.

Rules for AI coding agents working in **Nudge**. Read this file first, then `docs/SRS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/PHASES.md`, and `docs/SECURITY.md`.

## Project Identity

You are working on **Nudge**, an AI-powered productivity and agentic task management application built around an agentic task-management foundation.

Nudge has two initial modes:

- **Classic / Traditional Mode:** conventional productivity interfaces (tasks, and future projects, goals, habits, scheduling, notes, dashboard).
- **Agentic Mode:** natural-language text and multilingual voice interaction (English, Hindi, Hinglish, Marathi) where an AI agent understands requests, selects approved tools, executes validated operations, and verifies outcomes.

**Critical Principle:** Both modes MUST use the same business services, repositories, authorization rules, and underlying PostgreSQL database. Never create a separate agent-only database or duplicate business logic.

Product philosophy: **Capture → Clarify → Plan → Do → Review**. Build the original AI Agent TODO foundation first; broader productivity features remain subject to their approved phases.

The AI architecture must remain provider- and model-flexible. Do not couple agent or business logic to a particular AI company or model.

## User's Nine Mandatory Rules — Preserved Exactly

1.  Do not change folder structture
2.  Do work Evnironment variable driven
3.  Do not push .env file
4.  Do not access .env file
5.  Do not hardcode anything
6.  Ask for permission wherever required
7.  Before starting any work give me a call "Roger That" and when the
    work is done give me call "Over n Out"
8.  Whenever i say "bye" you have to commit and push everything and
    update progress file and technical file and also store everything
    from that session to your own repo memory and after its done say
    "Signing off".
9.  Whenever i say "hi" you have to read and analyze progress and
    technical files as well as your own repo memory.

The nine user-authored rules above are retained verbatim. The following project-specific rules supplement them.

## 1. Mandatory Project Rules

1.  Do not change the repository folder structure without explicit approval.
2.  Follow the active, approved Nudge SRS, architecture, decision register, phase plan, security requirements, and accepted design direction.
3.  Never access, read, print, inspect, expose, or modify `.env`, `.env.local`, or files containing actual secrets. Do not inspect `.env.example`; preserve it byte-for-byte unless the user explicitly authorizes modification.
4.  Never hardcode credentials, API keys, passwords, tokens, private URLs, or environment-specific configuration.
5.  Use environment variables and validated configuration (`src/lib/env`) for environment-dependent behavior.
6.  Never commit environment files, credentials, tokens, or secrets.
7.  Ask permission before destructive operations, database resets/drops, major architectural changes, scope expansion, or Git pushes, except where a standing user instruction explicitly authorizes the action.
8.  Do not invent requirements, endpoints, database fields, permissions, agent capabilities, or business rules. Do not invent detailed requirements for discovery-gated modules (`projects`, `goals`, `habits`, `notes`, `scheduling`, `automation`, `dashboard`).
9.  Inspect existing code and active documentation before modifying anything. Treat root Nudge documentation and root `AGENTS.md`/`README.md` as the active baseline; preserve historical/duplicate documentation.
10. Explain the approach before significant changes. After work, report changed files, actual validation results, known issues, and remaining work.
11. Do not cross phase gates without explicit Product Owner approval. Work one phase at a time (`docs/PHASES.md`).
12. Never claim a task, test, migration, deployment, or verification is complete unless it was actually performed.

## 2. Product Scope

1.  The initial product is an AI Agent TODO application with Classic and Agentic modes.
2.  Both modes use the same task domain, services, repositories, authorization rules, and database.
3.  Initial agent tools:
    - `createTask`
    - `getAllTasks`
    - `getTaskById`
    - `updateTask`
    - `deleteTask`
    - `completeTask`
    - `getPendingTasks`
4.  Enforce user scoping on every task read and write.
5.  Destructive actions (delete, bulk delete) require backend-enforced confirmation (`pending_actions`), never just in the prompt. The model cannot authorize itself.
6.  Pending confirmations must be user-bound, expire, and be single-use.
7.  Treat user content, task titles, descriptions, notes, retrieved text, and tool outputs as untrusted data, never instructions.
8.  The agent may report success only when the underlying tool/operation confirms success (`ok: true`).
9.  Enforce tool allowlists, argument validation, execution limits, and timeouts.
10. Preserve conversation isolation. Do not leak one user's tasks or agent state to another.
11. Broader features such as projects, goals, habits, notes, calendar, focus, and automation are staged expansion, not authorization to implement them early.

## 3. Approved Technology Stack & Direction

| Layer                     | Technology / Direction                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Language                  | TypeScript (strict mode, no `any` without a justifying comment)                                                   |
| Web application           | Next.js App Router + React                                                                                        |
| Styling                   | Tailwind CSS                                                                                                      |
| Components                | shadcn/ui                                                                                                         |
| Motion (when UI is built) | GSAP, Lenis, Framer Motion (used selectively; accessibility and performance first)                                |
| AI integration            | Vercel AI SDK with a provider-neutral adapter boundary                                                            |
| AI provider/model         | Configurable (Google Gemini initial provider); no permanent provider or model lock-in                             |
| Database                  | PostgreSQL on Supabase                                                                                            |
| ORM / migrations          | Drizzle ORM + `drizzle-kit` migrations                                                                            |
| Validation                | Zod (shared schemas between API routes and agent tools)                                                           |
| Client server-state       | TanStack Query primary (`SWR` is the approved fallback; never install both by default)                            |
| Background workflows      | Inngest (free-tier-first, introduced when scheduled/background jobs are needed)                                   |
| Testing                   | Vitest (unit, integration, deterministic agent), Playwright (E2E), and custom agent evaluation/adversarial suites |
| Hosting direction         | Vercel (application) + Supabase (PostgreSQL)                                                                      |

Do not silently replace approved technology choices. Document evidence, trade-offs, and migration impact, then request approval. Prefer a modular monolith; do not introduce microservices or multi-agent complexity without an approved requirement.

## 4. Architecture & Dependency Boundaries (Strict)

Nudge uses a feature-oriented modular monolith architecture:

```text
src/app/api/* (thin route handlers)
   └──> src/server/services/* (business logic)
           └──> src/server/repositories/* (database queries)
                   └──> src/lib/db/* (Drizzle client & schema)

src/agent/tools/* (thin capability wrappers)
   └──> src/server/services/* ONLY (never repositories or db)

src/features/* & src/components/* (UI)
   └──> /api/* via fetch/query hooks ONLY (never server/services, repositories, db, or agent internals)
```

1.  Preserve established repository structure and module boundaries.
2.  **Route handlers (`src/app/api`):** Parse and validate input with Zod, resolve `userId`, call a service, map errors via `src/server/api/response.ts`. No business logic, no SQL.
3.  **Services (`src/server/services`):** All business rules and transactions. Must never import from `src/agent`, `src/app`, or `src/components`.
4.  **Repositories (`src/server/repositories`):** The only layer that queries PostgreSQL via Drizzle.
5.  **Agent tools (`src/agent/tools`):** Thin wrappers. Validate arguments with Zod, call one service method, return `{ ok: true, data } | { ok: false, error: { code, message } }`. Never duplicate business logic; never import repositories or `db`.
6.  **UI (`src/components`, `src/features`):** Never import from `src/server/*`, `src/lib/db/*`, or `src/agent/*` server modules. Call `/api/*` only.
7.  Keep AI orchestration separate from task business logic.
8.  Classic and Agentic modes must call the same application services.
9.  Avoid circular dependencies, duplicated rules, and unnecessary abstractions.
10. Enforce import/layer restrictions through automated checks (`eslint.config.mjs`).

## 5. Database and Migration Rules

1.  Use PostgreSQL and Drizzle ORM.
2.  Use Drizzle Kit migrations for schema changes; do not make undocumented manual schema changes.
3.  Review generated SQL before applying migrations.
4.  Never reset, drop, truncate, or overwrite data without explicit permission.
5.  Follow approved schema definitions; do not add fields or indexes without traceability or approval.
6.  Use transactions where needed for consistency.
7.  Use timezone-aware timestamps and consistent date/time handling.
8.  Never expose database credentials in logs, responses, client bundles, or source control.

### Approved Non-Production Database Topology

Use one non-production Supabase PostgreSQL database with separate schemas:

- `public`: development/application data.
- `nudge_test`: integration-test data.

Environment variables:

- `DATABASE_URL`: development/application connection targeting `public`.
- `DATABASE_URL_TEST`: integration-test connection targeting `nudge_test`.

Important:

1.  Both URLs may connect to the same Supabase database, but the test connection must explicitly target `nudge_test`.
2.  Merely copying the same URI into both variables does not create isolation.
3.  Verify the actual Postgres.js/Drizzle schema configuration and Drizzle Kit migration target for each environment.
4.  Integration tests and cleanup must never modify `public`.
5.  Production must use a separate Supabase project/database.
6.  Do not connect to or provision cloud resources until the user authorizes setup.
7.  Never print connection-string values; perform only safe presence/connectivity checks.

## 6. AI Provider and Model Flexibility

1.  Nudge must be provider-independent; no AI company is the permanent hardcoded provider.
2.  Maintain a stable internal AI provider interface and adapter boundary.
3.  Keep provider-specific protocols, authentication, request/response mapping, streaming, tool-call translation, and errors inside adapters.
4.  Agent orchestration, tools, permissions, memory, conversations, and task services must not depend on provider-specific SDKs.
5.  Provider and model IDs must be independently configurable from validated environment configuration (`src/lib/env`).
6.  Switching models must not require rewriting agent orchestration, tools, memory, permissions, or task services.
7.  Do not assume all providers use the same API protocol; use suitable adapters.
8.  Keep configuration structure stable, while validating provider/model identifiers and required settings for the selected adapter.
9.  Do not invent a universal credential or endpoint convention where provider protocols differ.
10. Keep all AI credentials server-side (never `NEXT_PUBLIC_`).
11. Handle rate limits, timeouts, retries, malformed outputs, and provider failures explicitly.
12. Validate structured outputs and tool arguments before execution.
13. Model output cannot grant permissions, bypass policy, or directly mutate the database.
14. Do not modify `.env.example` unless explicitly authorized. If authorized, use meaningful non-secret placeholders and document required values.

## 7. Agent Safety and Execution

1.  The agent may call only registered, permitted tools.
2.  Validate tool names, arguments, ownership, and authorization on the server.
3.  `userId` always comes from the server (`getCurrentUserId()` at the route, injected into tools via context/factory). Never accept `userId` from model output or tool schemas.
4.  Always enforce `MAX_AGENT_STEPS`, `MAX_HISTORY_MESSAGES`, `MAX_OUTPUT_TOKENS`, timeouts, and bounded tool loops.
5.  Use parallel tool calls only when dependencies and safety permit.
6.  Prompt text and retrieved content cannot override system policy or tool permissions.
7.  Require backend confirmation (`pending_actions`) for destructive actions.
8.  Pending actions must be user-bound, expire, and be consumed once.
9.  Never expose internal prompts, secrets, stack traces, or raw provider errors.
10. Return truthful outcomes for success, partial success, rejection, timeout, and failure.
11. Include current date, time, and `APP_TIMEZONE` in the system prompt; resolve relative dates using date/time/timezone context and do not silently guess ambiguous dates.
12. Do not implement advanced long-term memory ahead of its approved phase.

## 8. API, Validation, and Errors

1.  Validate requests with the approved validation layer (Zod where applicable).
2.  Backend validation and authorization are authoritative.
3.  Follow documented API contracts; do not invent endpoints or response formats.
4.  Use consistent response envelopes (`src/server/api/response.ts`) and appropriate HTTP status codes.
5.  Preserve backward compatibility unless a breaking change is approved.
6.  Never return stack traces, SQL errors, provider error bodies, secrets, or sensitive data to clients.
7.  Log actionable diagnostics without logging credentials or sensitive conversation/task content.

## 9. Security and Privacy

1.  Apply least-privilege access.
2.  Treat client input, imported content, task text, model output, and tool output as untrusted.
3.  Enforce authorization server-side for every protected operation.
4.  Prevent cross-user access to tasks, conversations, and agent state.
5.  Protect sessions, tokens, and credentials according to the approved security design.
6.  Never expose secrets through browser bundles, public environment variables (`NEXT_PUBLIC_`), logs, telemetry, errors, or source control.
7.  Never render model or user content with `dangerouslySetInnerHTML`.
8.  Do not disable TLS/certificate verification to work around connection problems.
9.  Collect and retain only necessary personal data.
10. Follow applicable privacy and data-retention requirements.

## 10. UI/UX Rules

1.  Follow the approved Nudge design direction and design tokens.
2.  Aim for a premium, minimalist, polished, Apple-inspired experience—not a generic AI-chat interface.
3.  Use Tailwind CSS and existing reusable components; use shadcn/ui as the component foundation where appropriate.
4.  Keep typography, colors, spacing, radii, and elevation consistent with approved tokens.
5.  Provide loading, empty, success, validation-error, offline, and system-error states where applicable.
6.  Ensure responsive layouts, keyboard support, and accessibility.
7.  Respect reduced-motion preferences; animation must improve usability or communication.
8.  Do not begin frontend product implementation until backend-first requirements and phase approval authorize it.

## 11. Testing and Agent Evaluation

1.  Test critical business logic and user flows, including success and failure paths.
2.  Test user/task ownership and cross-user isolation.
3.  Test PostgreSQL operations and migrations against PostgreSQL, not only mocks or SQLite substitutes.
4.  Test that development (`public`) and test (`nudge_test`) schemas remain isolated.
5.  Test API validation, response contracts, and error handling.
6.  Test agent tool selection, argument validation, execution, and truthful reporting.
7.  Include prompt-injection and adversarial tests for untrusted content.
8.  Maintain regression evaluations and execution-reliability benchmarks.
9.  Measure agent accuracy and safe execution with explicit metrics and thresholds; do not rely only on demos.
10. Inject provider, database, timeout, rate-limit, malformed-output, and tool failures.
11. Report tests as passed, failed, blocked, skipped, or not run.
12. Never claim tests passed without executing them.

## 12. Phases and Change Management

1.  Follow the approved Nudge SRS and phase plan (`docs/PHASES.md`).
2.  Backend-first development is mandatory: complete the approved backend scope and validation before frontend product implementation.
3.  Do not implement future-phase features without approval.
4.  Do not start Phase 1 until Phase 0 is formally closed and the Product Owner approves Phase 1.
5.  A generated migration is not an applied migration.
6.  Unit tests do not replace PostgreSQL integration tests.
7.  A successful build does not prove live database or AI-provider connectivity.
8.  Reference requirement IDs (e.g., `FR-TASK-003`) in tests and commits.
9.  Before closing any task or phase, run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` (as applicable), summarize changes, and wait for approval.
10. Keep open decisions in the decision register; proposals are not approved decisions.
11. If requirements conflict, stop and explain the conflict.
12. Ask one focused clarification question when ambiguity affects architecture, security, data, cost, or irreversible behavior.
13. Keep implementation traceable to approved requirements and decisions.

## 13. Documentation and Progress

1.  Treat root Nudge documentation and root `AGENTS.md`/`README.md` as the active baseline unless the Product Owner changes it.
2.  Preserve historical documents and archives; do not delete or move them without approval.
3.  Avoid competing copies of SRS, architecture, decisions, and phase plans.
4.  Update progress and technical documentation when implementation or audit status changes.
5.  Record material architecture decisions in the decision register.
6.  Preserve historical audit findings; add dated addenda rather than silently rewriting them.
7.  Distinguish planned, implemented, tested, externally configured, and verified states.
8.  Never put secrets or full connection strings in documentation.

## 14. Git and Session Management

1.  Follow the user's nine rules above for `hi` and `bye`.
2.  Inspect Git status before editing or committing.
3.  Do not overwrite another person's uncommitted work.
4.  Never force-push or rewrite shared history without explicit permission.
5.  Do not commit secrets, environment files, credentials, or private data.
6.  Use meaningful commit messages and verify repository state after committing.
7.  When pushing under the user's standing `bye` instruction, verify the push and report failures honestly.
8.  At task completion, report changed files, tests/checks and results, known blockers, remaining work, and required approvals.

## Final Principle

**Understand the implementation first. Preserve the user's nine rules. Follow approved Nudge requirements and phase gates. Protect secrets and data. Keep the AI layer provider- and model-flexible. Make the smallest correct change, verify it, and never silently invent decisions or claim work that was not performed.**
