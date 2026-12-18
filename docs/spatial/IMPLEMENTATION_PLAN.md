# Nudge Spatial — Implementation Plan (Stage B)

**Date:** 2026-12-18  
**Architecture:** Isolated `/spatial` route + `src/features/spatial/` module sharing Nudge's existing APIs, services, auth, and PostgreSQL database.

---

## Work Packages

### WP-1: Repo Hygiene & Static Assets
- **Changes:**
  - Add `docs/Nudge_Spatial_Liquid_Glass_Antigravity_Handoff_v2/**` to `ignores` in `eslint.config.mjs`.
  - Copy `quiet-studio`, `luxury-salon`, and `concrete-loft` (`.webp`, `.avif`) from the handoff `assets/backgrounds/` into `public/spatial/backgrounds/`.
- **Acceptance:** `npm.cmd run lint` passes without scanning prototype `source/`.

### WP-2: Scoped Spatial Styles, Math & Liquid Glass Primitives
- **Changes:**
  - `src/features/spatial/styles/spatial.css`: All `--spatial-*` variables, `--u` artboard scaling, `.liquid-glass-{clear,frosted,deep,tinted}`, `.glass-hit-target`, and `@media (prefers-reduced-transparency: reduce)` / `@media (prefers-reduced-motion: reduce)` rules scoped strictly under `.nudge-spatial`.
  - `src/features/spatial/lib/spatial-math.ts`: `DEPTH` Z-layers, `clampTilt`, `resolveLayoutTier` (`spatial | tablet | mobile`).
  - `src/features/spatial/hooks/use-layout-tier.ts` & `use-spatial-settings.ts` (persists room, depthScale, parallaxEnabled under `nudge:spatial:settings:${userId}`).
  - `src/features/spatial/components/LiquidGlass.tsx`, `SpatialStage.tsx`, `DepthPlane.tsx`, `EnvironmentLayer.tsx`.
- **Acceptance:** Zero Classic CSS leakage; pointer parallax uses `requestAnimationFrame` + CSS variables without React re-renders; reduced-motion disables tilt/drift.

### WP-3: Real-Backend Spatial To-Do & Agent Workspace
- **Changes:**
  - `MenuRail.tsx`: `Today`, `Upcoming`, `All`, `Completed`, `High Priority` filters.
  - `SpatialTaskPill.tsx` & `SpatialTaskPanel.tsx`: Powered by `useTasksQuery` and Nudge Task mutations (`create`, `update`, `complete`, `delete`), search (`q`), priority (`LOW | MEDIUM | HIGH`), due date, and `DeleteTaskDialog` confirmation.
  - `SpatialChatWindow.tsx`: Powered by `useChat` + `DefaultChatTransport("/api/chat")`, `useAgentSettingsQuery`, `useConversationsQuery`, `useConversationDetailQuery`, `ConfirmationCard` (`pending_actions` Confirm/Cancel), and `VoiceControls` (`useVoiceSession`). Clearly shows live vs. disabled agent status.
  - `SpatialHudBar.tsx` & `SpatialWorkspace.tsx`: Room switcher, depth/parallax controls, responsive 3-tier layout (`spatial` side-by-side, `tablet`/`mobile` segmented `Tasks | Assistant` tabs + bottom dock), and link back to Classic (`/`).
- **Acceptance:** Tasks created/completed/deleted in `/spatial` appear in `/` after reload and vice-versa; destructive agent operations require `pending_actions` confirmation; no mock fallback masks API failures.

### WP-4: Routes & Classic Experience Switcher
- **Changes:**
  - `src/app/spatial/layout.tsx` & `src/app/spatial/page.tsx`
  - `src/app/classic/page.tsx` (renders `<HybridWorkspace />`, keeping `/` unchanged)
  - `src/components/layout/TopBar.tsx`: Add a minimal `<Link href="/spatial">` pill alongside existing controls.
- **Acceptance:** `/` behaves identically to before; `/classic` and `/spatial` render cleanly.

### WP-5: Verification & Reporting
- **Checks:**
  - `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run build`
  - `npm.cmd run test:integration` (`BypassSandbox: true`, `nudge_test`)
  - Playwright E2E + responsive screenshots across `1440×900`, `1280×800`, `1024×768`, `820×1180`, `390×844`, `360×800` + reduced-motion + Classic↔Spatial sync + destructive confirmation.
  - Write `docs/spatial/IMPLEMENTATION_REPORT.md` and update `docs/PROGRESS.md` / `docs/TECHNICAL.md`.
