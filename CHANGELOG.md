# Changelog

All notable changes to **Nudge** will be documented in this file.

## [0.1.0] - 2026-12-15 — Project Initialization & Architecture Foundation

### Added

- Initialized **Nudge** Next.js App Router + TypeScript (strict) + Tailwind CSS foundation.
- Established feature-oriented modular monolith folder structure (`src/app`, `src/components`, `src/features`, `src/server`, `src/agent`, `src/lib`, `drizzle`, `tests`, `scripts`).
- Added baseline configuration for TypeScript (`tsconfig.json`), ESLint (`eslint.config.mjs` with layer boundary restrictions), Tailwind CSS / PostCSS (`postcss.config.mjs`), shadcn/ui (`components.json`), Drizzle (`drizzle.config.ts`), Vitest (`vitest.config.ts`), and Playwright (`playwright.config.ts`).
- Added core infrastructure boundaries: Zod-validated environment schema (`src/lib/env`), centralized error classes (`src/lib/errors`), structured logger (`src/lib/logger`), standardized API response/error handler (`src/server/api/response.ts`), Drizzle DB client boundary (`src/lib/db`), and `/api/health` endpoint.
- Added architectural, database, agent, and development documentation under `docs/`.
- Added GitHub Actions CI workflow (`.github/workflows/ci.yml`) for lint, typecheck, unit tests, and build.
