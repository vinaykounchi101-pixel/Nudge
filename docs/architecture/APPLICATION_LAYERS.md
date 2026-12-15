# Application Layers — Nudge

Nudge separates presentation, API transport, domain logic, persistence, and AI orchestration into explicit layers.

> **Architecture Adaptation Note:** The original `docs/ARCHITECTURE.md` drafted flat `src/services/`, `src/repositories/`, `src/db/`, and `src/validation/` folders. Nudge organizes these into `src/server/*`, `src/features/*`, `src/agent/*`, and `src/lib/*` to support a long-term modular monolith while preserving 100% of the original dependency rules.

## Layer Responsibilities

| Layer | Location | Responsibility |
|---|---|---|
| **App Router & API** | `src/app/` | Pages, layouts, route groups `(app)` / `(auth)`, and thin HTTP route handlers (`src/app/api/*`). Parses/validates requests, resolves `userId`, calls services, maps errors. |
| **Shared UI** | `src/components/` | Reusable design-system primitives (`ui/`), layout shells (`layout/`), navigation, feedback, and shared components. |
| **Feature Modules** | `src/features/<domain>/` | Client-side domain UI (`components/`, `hooks/`, `schemas/`, `types/`, `utils/`, `constants/`). Calls `/api/*` only. |
| **Server API Helpers** | `src/server/api/` | Standardized API response envelopes and `handleRoute()` error-to-HTTP mapping. |
| **Domain Services** | `src/server/services/` | All business rules, domain invariants, and transaction boundaries. Agnostic to HTTP and AI SDKs. |
| **Repositories** | `src/server/repositories/` | All PostgreSQL queries via Drizzle ORM. Enforces `user_id` scoping on every query. |
| **Permissions & Workflows** | `src/server/permissions/`, `src/server/workflows/`, `src/server/integrations/` | Authorization policies, Inngest workflow definitions, and external service adapters. |
| **Agent System** | `src/agent/` | Modular single-agent orchestrator, provider-neutral model adapter, thin tools, memory, conversation persistence, and evaluations. |
| **Shared Infrastructure** | `src/lib/` | Zod-validated `env`, `db` client/schema, `errors`, `logger`, `validation`, `ai` helpers, `utils`, and `constants`. |
