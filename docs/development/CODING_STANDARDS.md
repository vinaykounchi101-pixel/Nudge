# Coding Standards — Nudge

- **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`. Never use `any` without an inline comment explaining why.
- **Validation:** Use Zod schemas for all API inputs, environment variables, and agent tool arguments.
- **Errors:** Throw `AppError` subclasses (`src/lib/errors`) from services; map them consistently in `src/server/api/response.ts`. Never leak stack traces or provider error bodies to clients.
- **Dates:** Store UTC (`timestamptz`) in PostgreSQL; display in `APP_TIMEZONE`.
- **Modularity:** Keep files small and focused. Respect layer import boundaries (`docs/architecture/DEPENDENCY_RULES.md`).
- **UI & Motion:** Mobile-first, keyboard-accessible, calm design. Use GSAP, Lenis, and Framer Motion selectively and respect `prefers-reduced-motion`.
