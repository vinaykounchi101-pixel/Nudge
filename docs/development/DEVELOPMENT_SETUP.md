# Development Setup — Nudge

## Prerequisites

- **Node.js:** LTS (v22+ / v24+) and `npm`
- **Database:** Dedicated non-production Supabase PostgreSQL database (or local PostgreSQL 13+ for isolated tests). Never point local development or tests at production.

## Environment Configuration

1. Copy `.env.example` to `.env.local` and populate local non-production values.
2. `.env.local` is git-ignored; never commit or log secret values.
3. Startup validation runs through Zod in `src/lib/env`.

## Local Workflow

```bash
npm install
npm run lint
npm run typecheck
npm run test
npm run dev
```

Verify the application is running at `http://localhost:3000/api/health`.
