# System Overview — Nudge

**Nudge** is structured as a **feature-oriented modular monolith** built on Next.js App Router, TypeScript (strict), PostgreSQL (Drizzle ORM), and the Vercel AI SDK.

## Core Architectural Tenet

Traditional Mode (UI → `/api/*`) and Agentic Mode (Chat/Voice → `/api/chat` → Agent → Tools) **must** execute through the exact same `src/server/services/*` and `src/server/repositories/*` layers against the same PostgreSQL tables.

## High-Level Topology

```text
Browser (Next.js App Router + React + Tailwind + shadcn/ui)
  ├── Traditional Mode UI (src/features/*) ──> /api/* (src/app/api/*)
  └── Agentic Mode UI (chat / voice)     ──> /api/chat
                                                  │
                                                  v
                                     Central Agent Orchestrator (src/agent/*)
                                       ├── Provider Adapter (Gemini initial)
                                       ├── Context & Memory Managers
                                       └── Thin Tools (Zod validated)
                                                  │
                                                  v
                                    Shared Application Services (src/server/services/*)
                                      ├── Permissions & Confirmation Policies
                                      └── Repositories (src/server/repositories/*)
                                                  │
                                                  v
                                        PostgreSQL via Drizzle (src/lib/db/*)
```

## Target Deployment

- **Application Hosting:** Vercel (serverless/edge Next.js runtime)
- **Database:** Supabase PostgreSQL (separate non-production project for local dev; separate production project)
- **Background Workflows:** Inngest (free tier first, introduced when scheduled/proactive workflows are implemented)
