# Nudge

**Nudge** is an AI-powered productivity and agentic task management application that unifies traditional productivity workflows with an observable, safe agentic AI assistant.

## Product Direction

Nudge brings together:

- Task management (baseline foundation)
- Projects, goals, and milestones _(discovery-gated)_
- Habits and routines _(discovery-gated)_
- Intelligent planning and scheduling _(discovery-gated)_
- Notes and personal knowledge management _(discovery-gated)_
- An agentic AI assistant with tool calling and outcome verification
- Automation and proactive assistance _(discovery-gated)_
- Unified productivity dashboard _(discovery-gated)_
- Text and multilingual voice interaction (English, Hindi, Hinglish, Marathi)

**Core Architectural Principle:** Traditional Mode and Agentic Mode share the exact same business services, repositories, and PostgreSQL data.

## Prerequisites

- **Node.js:** LTS (verified on `v24.19.0`)
- **npm:** Verified on `11.17.0`
- **Database (for DB/integration phases):** Dedicated non-production Supabase PostgreSQL database for local development and an isolated test database (`DATABASE_URL_TEST`). Never point local development or tests at production.

## Installation & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example` and supply local non-production environment values. Never commit `.env.local` or expose secrets.
3. Run quality checks and deterministic tests:
   ```bash
   npm run lint
   npm run format:check
   npm run typecheck
   npm run test
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Verify the health endpoint at `http://localhost:3000/api/health`.

## Available Scripts

| Script                     | Purpose                                                             |
| -------------------------- | ------------------------------------------------------------------- |
| `npm run dev`              | Start Next.js development server                                    |
| `npm run build`            | Build production bundle                                             |
| `npm run start`            | Start production server                                             |
| `npm run lint`             | Run ESLint static analysis and layer boundary checks                |
| `npm run format`           | Format codebase with Prettier                                       |
| `npm run format:check`     | Check formatting with Prettier                                      |
| `npm run typecheck`        | Run TypeScript compiler check (`tsc --noEmit`)                      |
| `npm run test`             | Run deterministic Vitest unit & agent tests (no network/real model) |
| `npm run test:integration` | Run Vitest integration tests (requires `DATABASE_URL_TEST`)         |
| `npm run test:live`        | Run manual live-provider smoke tests (consumes quota)               |
| `npm run test:e2e`         | Run Playwright end-to-end tests                                     |
| `npm run db:generate`      | Generate Drizzle SQL migrations into `drizzle/migrations/`          |
| `npm run db:migrate`       | Apply Drizzle migrations                                            |
| `npm run db:studio`        | Open Drizzle Studio                                                 |

## Architecture Overview

Nudge uses a **feature-oriented modular monolith** with ESLint-enforced dependency boundaries:

- `src/app/api/*` → `src/server/services/*` → `src/server/repositories/*` → `src/lib/db/*`
- `src/agent/tools/*` → `src/server/services/*` only (never repositories or `db`)
- `src/features/*` & `src/components/*` → `/api/*` only

See [`docs/architecture/SYSTEM_OVERVIEW.md`](docs/architecture/SYSTEM_OVERVIEW.md) and [`docs/architecture/DEPENDENCY_RULES.md`](docs/architecture/DEPENDENCY_RULES.md) for details.

## Testing Instructions

- **Unit & Deterministic Agent Tests (`npm run test`):** Run offline with mocked models/repositories; safe for CI.
- **Integration Tests (`npm run test:integration`):** Require `DATABASE_URL_TEST` pointing to an isolated non-production test database. Fails explicitly if `DATABASE_URL_TEST` is unset.
- **End-to-End Tests (`npm run test:e2e`):** Run Chromium browser tests via Playwright against a running local server.
- **Live Provider Tests (`npm run test:live`):** Manual only; never run in CI.

## Future Database Configuration (Supabase PostgreSQL)

1. Provision a dedicated **non-production** Supabase project for local development (separate from production).
2. Set `DATABASE_URL` in `.env.local` (pooled connection string for runtime; `src/lib/db/index.ts` configures `prepare: false` and TLS for non-local hosts).
3. For migrations (`npm run db:migrate`), supply a direct/session connection string if required by Supabase.
4. Set `DATABASE_URL_TEST` to an isolated test database before running `npm run test:integration`.

## Future AI Provider Configuration (Gemini)

- Nudge uses a provider-neutral adapter (`src/agent/providers/`) behind `AI_PROVIDER` and `AI_MODEL` configuration.
- Google Gemini is the initial approved provider (`D-01`); credentials must remain server-side only (never `NEXT_PUBLIC_`).

## Installed Package Versions

| Package               | Installed Version | Role                            |
| --------------------- | ----------------- | ------------------------------- |
| `next`                | `15.5.29`         | Full-stack App Router framework |
| `react` / `react-dom` | `19.3.1`          | UI runtime                      |
| `typescript`          | `5.9.3`           | Strict type checking            |
| `tailwindcss`         | `4.3.5`           | Utility-first styling           |
| `drizzle-orm`         | `0.44.7`          | Type-safe PostgreSQL ORM        |
| `drizzle-kit`         | `0.31.11`         | SQL migration generator/runner  |
| `postgres`            | `3.4.11`          | PostgreSQL driver               |
| `zod`                 | `3.25.76`         | Schema validation               |
| `eslint`              | `9.39.5`          | Linting & boundary enforcement  |
| `prettier`            | `3.10.3`          | Code formatting                 |
| `vitest`              | `3.2.7`           | Unit & integration test runner  |
| `@playwright/test`    | `1.66.0`          | End-to-end browser testing      |

## Project Documentation

- [`AGENTS.md`](AGENTS.md) — Engineering and agent rules
- [`docs/SRS.md`](docs/SRS.md) — Software Requirements Specification (v1.1)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System architecture baseline
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Approved technology decisions and open items
- [`docs/PHASES.md`](docs/PHASES.md) — Staged implementation roadmap
- [`docs/SECURITY.md`](docs/SECURITY.md) — Security threats, controls, and privacy
- [`docs/reports/initialization/NUDGE_PHASE0_READINESS_AUDIT.md`](docs/reports/initialization/NUDGE_PHASE0_READINESS_AUDIT.md) — Phase 0 audit & readiness status
