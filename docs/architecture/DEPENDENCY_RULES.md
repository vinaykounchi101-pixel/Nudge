# Dependency Rules — Nudge

Strict import boundaries prevent business logic leakage, circular dependencies, and security bypasses.

## Allowed Import Matrix

| Source Layer | May Import From | Must NOT Import From |
|---|---|---|
| `src/app/api/**` | `src/server/api`, `src/server/services`, `src/lib/**`, `src/agent/**` (chat route only) | `src/server/repositories`, `src/lib/db`, `src/components` |
| `src/components/**`, `src/features/**` | `src/components/**`, `src/hooks/**`, `src/providers/**`, `src/lib/utils`, `src/lib/validation`, `src/lib/constants`, `src/types/**` | `src/server/**`, `src/lib/db/**`, `src/agent/**` (except shared UI types) |
| `src/agent/**` | `src/server/services`, `src/lib/**` (excluding `src/lib/db` in tools), `src/types/**` | `src/server/repositories`, `src/lib/db` (in `src/agent/tools/**`), `src/app/**`, `src/components/**` |
| `src/server/services/**` | `src/server/repositories`, `src/server/permissions`, `src/lib/**`, `src/types/**` | `src/agent/**`, `src/app/**`, `src/components/**`, `src/features/**` |
| `src/server/repositories/**` | `src/lib/db`, `src/lib/errors`, `src/lib/logger`, `src/types/**` | `src/server/services/**`, `src/agent/**`, `src/app/**`, `src/components/**` |
| `src/lib/db/**` | `src/lib/env`, `drizzle-orm` | Everything else |

## Enforcement

- ESLint (`eslint.config.mjs`) enforces `no-restricted-imports` rules across layer boundaries.
- Agent tools (`src/agent/tools/*`) must never import `src/server/repositories/*` or `src/lib/db/*`.
- Client components (`src/components/*`, `src/features/*`) must never import server-only modules (`src/server/*`, `src/lib/db/*`).
