# Nudge Spatial — Implementation & Agent Crew Report

**Date:** 2026-12-18  
**Route:** `/spatial` (plus `/classic` alias; `/` preserved as Classic Nudge)  
**Status:** Verified & Ready for Review (Local, Uncommitted)

---

## 1. Summary of Changes

### 1.1 Immediate, Lag-Free Pointer Parallax (Without Cursor Spotlight)
- **Removed** all cursor-following radial illumination (`--spatial-gx`, `--spatial-gy`) and spring-damped `requestAnimationFrame` inertia.
- **Restored** direct, immediate pointer-responsive spatial parallax in `SpatialStage.tsx`, `EnvironmentLayer.tsx`, `spatial.css`, and `SpatialHudBar.tsx`:
  - `pointermove` directly updates `--spatial-rx`, `--spatial-ry` (clamped to `±2.6deg * depthScale`) and background counter-shift `--spatial-bg-x`, `--spatial-bg-y` (`±10px * depthScale`).
  - Glass surface reflections remain static overhead studio highlights (`::before` linear gradient).
  - `prefers-reduced-motion: reduce` and `Pointer Parallax: Off` cleanly disable all rig tilt and backdrop shift.

### 1.2 Agent Crew & Create Agent Integration
- **Engine, Separation & Persistence (`src/features/spatial/lib/agents/`):**
  - `types.ts`, `engine.ts`, `separation.ts`, `storage.ts` implementing `MAX_CREW_SLOTS = 3` (default **Nova** Planner + **Bolt** Builder + 1 empty slot), pairwise separation, safe perimeter waypoints avoiding `[data-agent-avoid]` panels, and `localStorage` persistence (`nudge:spatial:agent-crew:v1`).
  - Supports states `idle`, `thinking`, `working`, `waiting` (20s idle transition), `blocked`, and `done`.
- **Dependency-Free 3D-Styled UI (`src/features/spatial/components/agents/`):**
  - `BotAvatar.tsx`: Dependency-free 3D-shaded SVG/CSS avatar supporting all 7 starter shapes (`lightbulb`, `controller`, `barbell`, `mug`, `chat`, `sprout`, `watering-can`), body/eye colors, `neutral`/`happy` moods, `lookAt`, `yaw`, and `reducedMotion`.
  - `CreateAgentSheet.tsx`: Name, Role (`planner` | `builder` | `reviewer`), live preview, 7 body shapes, 6 body colors, 4 eye colors, Happy mood toggle, and 3/3 full-crew replacement gate.
  - `AgentPopover.tsx`: Inline Rename, Pause/Resume, Remove, live state badge, and plan checklist.
  - `ActivityDrawer.tsx` & `AgentCrewLayer.tsx`: Desktop/tablet perimeter floating avatars with SVG dotted handoff arcs and `+ Create agent` ghost slot; compact docked 32px pill strip above bottom `GlassDock` on mobile; static dock row under `prefers-reduced-motion`.
- **Truthful Nudge `/api/chat` Integration (`AgentCrewProvider.tsx`, `SpatialChatWindow.tsx`):**
  - `beginNudgeRun()` and `recordNudgeOutcomes()` connect Agent Crew states and `ActivityDrawer` entries directly to real `/api/chat` tool invocations (`createTask`, `updateTask`, `completeTask`, `deleteTask`, `getAllTasks`, `getPendingTasks`, `getTaskById`) and error/confirmation states without fabricating outcomes or adding separate AI providers/backends.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| ESLint | `npm.cmd run lint` | **PASS** (0 errors, 0 warnings) |
| TypeScript | `npm.cmd run typecheck` | **PASS** (0 errors) |
| Unit & Agent Tests | `npm.cmd run test` | **PASS** (26 files, 100/100 tests) |
| Production Build | `npm.cmd run build` | **PASS** (`/` 204 kB, `/classic` 204 kB, `/spatial` 207 kB) |
| Playwright E2E (`nudge_test`) | `npx.cmd playwright test tests/e2e/spatial.spec.ts --reporter=list` | **PASS** (2/2 tests, 0 page errors, 0 horizontal overflow across 6 viewports + reduced-motion) |

### E2E Assertions Verified
- Immediate pointer parallax (`--spatial-rx`, `--spatial-ry`, `transform !== "none"`) with no `--spatial-gx` / `--spatial-gy` cursor spotlight.
- `prefers-reduced-motion` disables parallax and renders `agent-crew-reduced-row`.
- `+ Create agent` opens `CreateAgentSheet`, creates `Echo`, and logs `"Joined crew"` in `ActivityDrawer`.
- `/spatial` ↔ `/` task sync and Classic Nudge preservation verified.

---

## 3. Screenshots Captured (`docs/spatial/screenshots/`)
- `spatial-desktop-1440x900.png`
- `spatial-loading-1440x900.png`
- `spatial-laptop-1280x800.png`
- `spatial-compact-1024x768.png`
- `spatial-tablet-820x1180.png`
- `spatial-mobile-390x844.png`
- `spatial-small-mobile-360x800.png`
- `spatial-reduced-motion-1280x800.png`

---

## 4. Remaining Notes
- Changes remain local and uncommitted as requested.
- Classic Nudge (`/` and `/classic`), backend routes, and `package.json` dependencies are untouched.
