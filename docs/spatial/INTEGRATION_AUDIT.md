# Nudge Spatial — Integration Audit (Stage A)

**Date:** 2026-12-18  
**Reference Package:** `docs/Nudge_Spatial_Liquid_Glass_Antigravity_Handoff_v2/Nudge_Spatial_Liquid_Glass_Complete_Handoff/`  
**Target Repository:** `e:\Projects\Nudge`  
**Status:** Complete (Read-Only Audit)

---

## 1. Current Nudge Architecture Map

| Layer | Technology / Path | Notes |
| --- | --- | --- |
| Framework & Runtime | Next.js `15.5.29` (App Router), React `19.3.1`, TypeScript `5.9.3` (strict) | `poweredByHeader: false` in `next.config.ts` |
| Styling | Tailwind CSS `4.3.5`, `src/app/globals.css`, `src/styles/{tokens,themes}.css` | Light default (`#F8FAFF`) + Dark Graphite (`#101114`) via `data-theme` + `ThemeProvider` |
| Root Entry | `src/app/layout.tsx`, `src/app/page.tsx` | `RootLayout` wraps `ThemeProvider` + `QueryProvider`; `/` renders `<HybridWorkspace />` |
| State & Data Fetching | TanStack Query `@tanstack/react-query` `5.108.7` | `useTasksQuery`, `useCreateTaskMutation`, `useUpdateTaskMutation`, `useCompleteTaskMutation`, `useDeleteTaskMutation`, `useAgentSettingsQuery`, `useConversationsQuery`, `useConfirmActionMutation`, `useCancelActionMutation` |
| AI & Streaming | `ai` `7.1.7`, `@ai-sdk/google` `4.0.141`, `@ai-sdk/react` `4.0.203` | `useChat` + `DefaultChatTransport({ api: "/api/chat" })`; `runAgent` in `src/agent/run-agent.ts` |
| Task Domain | `src/validation/task.schema.ts`, `src/features/tasks/types/task.ts` | `TaskDto`: `id`, `userId`, `title`, `description`, `completed`, `dueDate`, `priority` (`"LOW" \| "MEDIUM" \| "HIGH"`), `createdAt`, `updatedAt` |
| Auth / User Scoping | `src/lib/constants/index.ts` (`getCurrentUserId()`) | Server-side user resolution (`"local-user"` during single-user dev); never client-supplied |
| Database | PostgreSQL on Supabase + Drizzle ORM (`public` & `nudge_test` schemas) | Enforced via `src/server/repositories/*` and `src/server/services/*` |
| ESLint Boundaries | `eslint.config.mjs` | `src/components/**/*` and `src/features/**/*` cannot import `@/server/*`, `@/lib/db/*`, or `@/agent/*` |

---

## 2. Files & Routes to Preserve (Protected Classic Boundary)

- **Protected unmodified:**
  - `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/styles/tokens.css`, `src/styles/themes.css`
  - `src/features/tasks/**`, `src/features/agent/**` (except reading/reusing existing hooks)
  - `src/app/api/**`, `src/server/**`, `src/agent/**`, `src/lib/**`, `drizzle/**`
  - `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`
- **Minimal shared touchpoints:**
  - `eslint.config.mjs`: add `docs/Nudge_Spatial_Liquid_Glass_Antigravity_Handoff_v2/**` to `ignores` so ESLint does not scan the extracted reference `source/` folder.
  - `src/components/layout/TopBar.tsx`: add a restrained, discoverable `<Link href="/spatial">` ("Spatial") entry point without altering existing Classic layout, controls, or E2E selectors.

---

## 3. Compatible Prototype Components vs. Reference-Only Material

| Prototype Module | Decision | Adaptation Notes |
| --- | --- | --- |
| `spatial-math.ts`, `DEPTH`, `resolveLayoutTier` | **Port** | Pure math/tier utilities (`spatial`, `tablet`, `mobile`); zero external deps |
| `SpatialStage`, `DepthPlane`, `EnvironmentLayer` | **Port (adapted)** | Replace `motion` `MotionValue` with zero-re-render `requestAnimationFrame` + CSS custom properties (`--rx`, `--ry`, `--gx`, `--gy`) so zero new deps are needed; honor `prefers-reduced-motion` |
| `LiquidGlass` (`GlassSurface`, `GlassPill`, `GlassButton`, `GlassDock`, `GlassSegmented`) | **Port (scoped)** | Scope CSS classes under `.nudge-spatial`, cap `backdrop-filter` layers `<= 8`, provide `prefers-reduced-transparency` opaque fallback |
| `SpatialHudBar` | **Port (adapted)** | Room background switcher (`quiet-studio`, `luxury-salon`, `concrete-loft`), depth/parallax toggles, reduced-motion indicator, and Classic link (`/`) |
| `MenuRail`, `TaskPanel`, `TaskPill` | **Port & Wire to Nudge API** | Replace `localStorage` `todo-store.ts` with `useTasksQuery` + Task mutations; align fields strictly to `TaskDto` (`title`, `description`, `dueDate`, `priority`, `completed`) |
| `ChatWindow`, `ChatBubble`, `ChatComposer` | **Port & Wire to Nudge API** | Replace `MockTodoAgent` with `useChat` + `DefaultChatTransport("/api/chat")`, shared `conversations`, `VoiceControls` / `useVoiceSession`, and `ConfirmationCard` (`pending_actions` Confirm/Cancel) |
| `MediaShowcaseView`, `SocialSpatialView`, `reference-content.ts` | **Omit** | Reference-only demo views outside Nudge scope |
| `open-bot-avatar`, `@ui-sdk/*` | **Defer / Omit in v1** | Prototype requires `open-bot-avatar@0.5.2` + `motion@15` + `next@16.5.1`; Spatial Nudge must work without 3D avatars or GPU dependencies |

---

## 4. Conflicts & Dependency Gaps

1. **Package Version Delta:** Prototype targets `next ^16.5.1`, `motion ^15.0.2`, `@phosphor-icons/react ^2.1.10`, `open-bot-avatar 0.5.2`. Nudge runs `next 15.5.29`, `react 19.3.1`, `tailwindcss 4.3.5`, `lucide-react`. **Resolution:** Implement `/spatial` using Nudge's existing dependencies (`react`, `lucide-react`, `@tanstack/react-query`, `@ai-sdk/react`, `tailwindcss`) with native CSS 3D + `requestAnimationFrame` parallax—requiring **zero `package.json` changes**.
2. **Domain Model Differences:** Prototype tasks have `list` and `tags` strings; Nudge `TaskDto` has `title`, `description`, `dueDate`, `priority` (`"LOW" | "MEDIUM" | "HIGH"`), and `completed`. **Resolution:** Do not invent backend fields; use Nudge's real `TaskDto` fields and map `MenuRail` filters to `/api/tasks` (`today`, `upcoming`, `all`, `completed`, `high` priority).
3. **Global CSS Isolation:** Prototype's `globals.css` styles `:root` and `html, body` globally. **Resolution:** Scope all spatial variables, backgrounds, and glass utility classes under `.nudge-spatial` in `src/features/spatial/styles/spatial.css` imported only by `src/app/spatial/layout.tsx`.
4. **Offline Font Safety:** Prototype uses `next/font/google`, which requires network access at `next build`. **Resolution:** Inherit Nudge's existing system sans/mono stack in `.nudge-spatial` so offline/sandboxed `next build` stays fast and reliable.

---

## 5. API & Service Contracts to Reuse

- **Tasks:** `GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/[id]`, `POST /api/tasks/[id]/complete`, `DELETE /api/tasks/[id]` via `src/features/tasks/hooks/use-tasks.ts`.
- **Agent & Conversations:** `POST /api/chat` (`useChat` + `DefaultChatTransport`), `GET/POST /api/conversations`, `GET/PATCH/DELETE /api/conversations/[id]`, `POST /api/confirmations/[id]/confirm`, `POST /api/confirmations/[id]/cancel`, `GET/PATCH /api/agent/settings` via `src/features/agent/hooks/use-agent.ts`.
- **Voice:** `/api/voice/transcribe`, `/api/voice/synthesize` via `useVoiceSession`.

---

## 6. Proposed Isolated Route & Module Structure

```text
public/spatial/backgrounds/          # Copied room images (quiet-studio, luxury-salon, concrete-loft .webp/.avif)
src/app/classic/page.tsx             # Safe alias rendering <HybridWorkspace />
src/app/spatial/layout.tsx           # Route-scoped layout (.nudge-spatial) + spatial.css
src/app/spatial/page.tsx             # Mounts <SpatialWorkspace />
src/features/spatial/
  index.ts
  styles/spatial.css                 # Scoped under .nudge-spatial
  lib/spatial-math.ts                # DEPTH layers, clampTilt, resolveLayoutTier
  hooks/use-layout-tier.ts
  hooks/use-spatial-settings.ts      # User-scoped localStorage preferences (room, depthScale, parallax)
  components/
    LiquidGlass.tsx                  # GlassSurface, GlassPill, GlassButton, GlassDock, GlassSegmented
    SpatialStage.tsx                 # CSS 3D perspective + RAF pointer parallax + reduced-motion fallback
    DepthPlane.tsx
    EnvironmentLayer.tsx
    SpatialHudBar.tsx                # Room switcher, depth/parallax controls, Classic link
    MenuRail.tsx                     # Today, Upcoming, All, Completed, High Priority
    SpatialTaskPanel.tsx             # Search, filters, quick-add, inline edit, delete dialog
    SpatialTaskPill.tsx              # Task row + priority dot + due chip + inline edit
    SpatialChatWindow.tsx            # Live Nudge Assistant (useChat + ConfirmationCard + VoiceControls)
    SpatialWorkspace.tsx             # Main orchestrator (spatial/tablet/mobile tiers)
```

---

## 7. Implementation Sequence

1. **WP-1 (Audit, ESLint & Assets):** Update `eslint.config.mjs` ignore list for the extracted handoff folder; copy room background assets to `public/spatial/backgrounds/`.
2. **WP-2 (Spatial Foundation & Scoped Styles):** Create `src/features/spatial/styles/spatial.css`, `spatial-math.ts`, `use-layout-tier.ts`, `use-spatial-settings.ts`, `LiquidGlass.tsx`, `SpatialStage.tsx`, `DepthPlane.tsx`, and `EnvironmentLayer.tsx`.
3. **WP-3 (Spatial To-Do & Agent Workspace):** Build `MenuRail`, `SpatialTaskPill`, `SpatialTaskPanel`, `SpatialChatWindow`, `SpatialHudBar`, and `SpatialWorkspace` wired to Nudge's real Task, Agent, Confirmation, and Voice hooks.
4. **WP-4 (Routes & Experience Switcher):** Add `src/app/spatial/layout.tsx`, `src/app/spatial/page.tsx`, `src/app/classic/page.tsx`, and a restrained `Spatial` link in `src/components/layout/TopBar.tsx`.
5. **WP-5 (Verification & Handoff):** Run `lint`, `typecheck`, `test`, `build`, `test:integration`, Playwright E2E + responsive screenshots (`1440×900`, `1280×800`, `1024×768`, `820×1180`, `390×844`, `360×800`), and write `docs/spatial/IMPLEMENTATION_REPORT.md`.
