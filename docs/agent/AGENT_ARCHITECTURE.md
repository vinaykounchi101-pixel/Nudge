# Agent Architecture — Nudge

Nudge implements a **modular single-agent architecture** (`D-04`): one central orchestrator (`src/agent/core/orchestrator/`) coordinating specialized capability groups (`src/agent/capabilities/`).

## Components

- **Orchestrator (`src/agent/core/orchestrator`):** Runs the bounded Vercel AI SDK tool loop (`MAX_AGENT_STEPS`).
- **Execution (`src/agent/core/execution`):** Handles step tracking, cancellation, timeouts, and trace recording.
- **Context (`src/agent/core/context`):** Injects server-derived `AgentContext` (`userId`, `conversationId`, `now`, `APP_TIMEZONE`).
- **Policies (`src/agent/core/policies`):** Enforces destructive-action confirmation, prompt-injection boundaries, and permission checks.
- **Provider Adapter (`src/agent/providers`):** Isolates LLM SDK specifics (`Gemini` initially) behind a provider-neutral interface.
- **Tools (`src/agent/tools`):** Thin, Zod-validated wrappers around `src/server/services/*`.
- **Capabilities (`src/agent/capabilities`):** Modular tool-group registrations (tasks initially; future domains only after discovery).
- **Memory (`src/agent/memory`):** Interfaces for working, conversation, user, application, and future semantic memory.
- **Conversations (`src/agent/conversations`):** History loading, truncation (`MAX_HISTORY_MESSAGES`), and persistence coordination.
- **Evaluations (`src/agent/evaluations`):** Evaluation harness and scoring definitions.
