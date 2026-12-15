# VK_ToDo

A next-generation, all-in-one productivity application that combines traditional productivity workflows with an agentic AI assistant.

## Product direction

VK_ToDo brings together:
- Traditional task management.
- Projects, goals, milestones, habits and routines.
- Intelligent planning and scheduling.
- Notes and personal knowledge management.
- An agentic assistant that can understand requests, use approved tools and verify outcomes.
- Automation and proactive assistance.
- A unified productivity dashboard.
- Text and multilingual voice interaction.

**Traditional Mode and Agentic Mode use the same backend services and data.** An action performed by the assistant must immediately be reflected in the normal application UI.

The product direction is approved; detailed requirements for the broader modules are still being discovered. Do not invent or implement unspecified behavior. See [`docs/SRS.md`](docs/SRS.md) and [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Current status

Track delivery in [`docs/PHASES.md`](docs/PHASES.md). No implementation is authorized merely by updating these documents. Work one phase at a time and wait for explicit approval before coding.

## Documentation

| File | Purpose |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Rules for coding agents |
| [`docs/SRS.md`](docs/SRS.md) | Product requirements and approved scope |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System layers, data model and flows |
| [`docs/PHASES.md`](docs/PHASES.md) | Staged implementation roadmap |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Threats, controls and privacy |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Approved technology decisions and remaining decisions |

## Approved technology direction

| Layer | Decision |
|---|---|
| Language | TypeScript (strict) |
| Application | Next.js App Router + React |
| Styling / components | Tailwind CSS + shadcn/ui |
| Motion | GSAP, Lenis and Framer Motion, used selectively |
| Agent integration | Vercel AI SDK |
| AI provider strategy | Provider-neutral adapter; Gemini initially |
| Speech input | Hybrid: browser Web Speech API + Gemini transcription path |
| Speech output | Gemini TTS primary; browser SpeechSynthesis fallback |
| Database | PostgreSQL |
| ORM / migrations | Drizzle ORM + drizzle-kit |
| Validation | Zod |
| Client server-state | TanStack Query primary; SWR is the approved fallback alternative |
| Background workflows | Inngest, free tier first |
| Hosting target | Vercel (application) + Supabase (PostgreSQL) |
| Tests | Vitest + Playwright + agent evaluation/adversarial suites |

See `docs/DECISIONS.md` for rationale, caveats and the exact boundaries of each decision.

## Local development prerequisites

- Node.js LTS and npm.
- PostgreSQL 13 or newer for local development and isolated tests; no Docker is required by the original development constraint.
- A Gemini API key for initial AI integration, subject to current model availability, free-tier quotas and terms.
- An Inngest account only when cloud background workflows are introduced; use its local development tooling during development.

Production hosting is planned for Vercel + Supabase. Local development database hosting (local PostgreSQL versus a dedicated Supabase development project) remains an implementation setup choice to confirm before Phase 0 database setup. Never use the production database for local development or tests.

## Setup

The exact setup commands and environment variable names must be kept in sync with `package.json`, `drizzle.config.ts`, `src/lib/env.ts` and `.env.example`. Do not guess environment variable names.

1. Install dependencies with `npm install`.
2. Create `.env.local` from `.env.example` and supply secrets locally.
3. Apply Drizzle migrations with `npm run db:migrate`.
4. Start the application with `npm run dev`.
5. Verify the health endpoint at `/api/health`.

Do not expose, print, inspect or commit `.env.local` or secret values. `.env.example` is a names-only template.

## Scripts

The following script names are planned; verify actual availability in `package.json` before running them.

| Script | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run test` | Deterministic unit and agent tests |
| `npm run test:integration` | Integration tests against a dedicated test database |
| `npm run test:live` | Explicitly invoked real-provider smoke tests; may consume quota |
| `npm run db:generate` / `db:migrate` / `db:studio` | Drizzle migration workflow |
| `npm run agent:cli` | Inspect agent execution trace (planned Phase 3) |

## Environment and cost controls

- Provider selection and model IDs are configuration, not hardcoded business logic.
- Provider keys remain server-side only.
- Gemini free-tier availability and quotas are not unlimited and may change. Track usage and fail gracefully at quota limits.
- Inngest Free currently publishes 50,000 executions/month and 500,000 events/month; execution accounting includes function runs and steps. Quota exhaustion pauses executions until the quota is available or the plan changes. Recheck official limits before implementation/deployment.
- Do not introduce a paid dependency without explicit approval.

## Design direction

The interface must be mobile-first, responsive, premium, calm and easy to use. Its visual language should be inspired by the simplicity and fluidity of Apple's website without copying it. Avoid generic AI-dashboard styling, excessive gradients, clutter and unnecessary bold typography. Use GSAP, Lenis and Framer Motion only where they improve real interaction quality; preserve accessibility and performance.

## Using this repository with an AI coding agent

Start each work session with:

> Read `AGENTS.md`, `docs/SRS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` and `docs/PHASES.md`. Explain the next approved step, show a small implementation plan and wait for my explicit approval before changing code. Do not silently expand scope or alter product decisions.
