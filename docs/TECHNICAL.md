# Nudge — Technical Reference

**Last Updated:** 2026-12-18  
**Framework:** Next.js `15.5.29` (App Router) + React `19.3.1` + TypeScript `5.9.3` (strict, `noUncheckedIndexedAccess`)  
**Styling:** Tailwind CSS `4.3.5` + shadcn/ui (`components.json`)  
**AI SDK:** `ai` `7.1.7` + `@ai-sdk/google` `4.0.141` + `@ai-sdk/react` `4.0.203`

## Architecture & Layer Boundaries
Enforced via `eslint.config.mjs` (`no-restricted-imports`):
- `src/app/api/*` → `src/server/services/*` (and `@/agent/run-agent` for `/api/chat`) → `src/server/repositories/*` → `src/lib/db/*` (only `/api/health` is exempt to call `checkDatabaseHealth()`).
- `src/agent/tools/*` → `src/server/services/*` only (never repositories or `db`).
- `src/components/*` & `src/features/*` → `/api/*` only.

## Classic TODO & UI Shell (Phase 1 + Handoff Redesign)
- **Theme & Tokens (`src/styles/tokens.css`, `src/styles/themes.css`, `src/providers/theme-provider.tsx`):** Light default (`#F8FAFF` bg, `#FFFFFF` surface, `#3882F6` primary, `#E8E4EF` lavender) + Dark Graphite (`#101114` bg, `#17191E` sidebar, `#1E2026` surface, `#262930` elevated, `#60A5FA` primary, `#34313F` lavender) switched via `data-theme` + `localStorage` (`ThemeProvider`). System sans-serif stack retained; `prefers-reduced-motion` honored in `src/app/globals.css`.
- **App Shell (`src/components/layout/`):** `Sidebar` (collapsible `260px`/`76px` desktop rail with `Today`, `Upcoming`, `Completed`, `All Tasks`, theme toggle, `Settings`), `TopBar` (dynamic greeting/date, `⌘K` search, `Classic | Agentic` segmented switch), `MobileNav` (fixed `<768px` bottom nav).
- **Classic TODO (`src/features/tasks/`):** `TaskService` + `TaskRepository` (`tasks`), `TasksWorkspace` (view filtering + `dueAfter`/`dueBefore` date filtering + 250ms debounced `q` search), `TaskProgressCard`, `DateStrip`, `QuickAddTask`, `TaskFilters`, `TaskList`, `TaskItem` (`40×40` mobile touch targets), `TaskForm`, `DeleteTaskDialog`, `Dialog` (focus trap + focus restoration).
- **API Helpers (`src/server/api/response.ts`):** `parseJsonBody(request)` maps malformed JSON to `400 VALIDATION_ERROR` across all JSON routes.
- **Confirmed Actions Hydration:** `GET /api/conversations/[id]` returns `confirmations` (`PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED`) via `ConfirmationService.listForConversation()` so `ConfirmationCard` renders accurate persisted status on reload.
- **Service & Repo:** `TaskService` + `TaskRepository` scoped by `userId` and targeting `nudge_test` in `NODE_ENV === "test"`.
- **UI (`src/features/tasks/`):** `TasksWorkspace` (supports `embedded` prop inside `HybridWorkspace`), `TaskFilters`, `TaskList`, `TaskItem`, `TaskForm`, `DeleteTaskDialog`.

## Agentic AI Architecture (Phase 2)
- **Provider Abstraction (`src/agent/providers/`):** `ModelProviderFactory` (`ProviderRegistryFactory`) decouples orchestration from provider SDKs. `GeminiProviderAdapter` reads `GOOGLE_GENERATIVE_AI_API_KEY ?? GEMINI_API_KEY` and `AI_MODEL` (default `gemini-2.5-flash`; live-verified with `gemini-3.5-flash-lite`) via `getServerEnv()` (which normalizes empty-string optional AI env vars to `undefined`) and classifies 429/timeout/auth/provider errors safely.
- **Tools (`src/agent/tools/`):** 7 approved tools (`createTask`, `getAllTasks`, `getTaskById`, `updateTask`, `deleteTask`, `completeTask`, `getPendingTasks`) built via `buildTaskTools(ctx)` with `userId` bound in closure, Zod input validation, and `{ ok: true, data } | { ok: false, error }` envelopes. `createTask` and `updateTask` use string-typed tool input schemas (`createTaskToolSchema`, `updateTaskToolSchema`) at the AI SDK boundary and parse `createTaskSchema`/`updateTaskSchema` once inside the execution handler to avoid double-transforming `dueDate`. `deleteTask` creates a `pending_actions` row via `ConfirmationService` and never deletes directly.
- **Orchestrator (`src/agent/run-agent.ts`):** Enforces `agentSettingsService.assertEnabled(userId)`, manages isolated conversation history (`MAX_HISTORY_MESSAGES`), runs `streamText` with `stepCountIs(MAX_AGENT_STEPS)`, `maxOutputTokens`, `maxRetries`, and `AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS)`, streams AI SDK UI message stream, and persists assistant parts + `tool_call_logs`.
- **Agent UI (`src/features/agent/`):** `HybridWorkspace` (desktop split view + mobile tabs + `pb-20` bottom clearance), `SettingsModal` (Light/Dark theme + `/api/agent/settings` agent & voice preferences), `AgentToggleControl` (`role="switch"` backed by `/api/agent/settings`), `ChatPanel` (`useChat` + `DefaultChatTransport`, `h-[calc(100dvh-16.5rem)]` mobile height above `MobileNav`), `ConversationSidebar`, `ToolCallCard`, `ConfirmationCard`, and `TracePanel`.

## Database & Schema Isolation (Supabase PostgreSQL 17.12, Port 6543)
- **Tables (`public` & `nudge_test`):** `tasks`, `agent_settings` (includes `voice_language`, `voice_auto_send`, `voice_tts_enabled`, `voice_style`), `conversations`, `messages` (cascade delete), `pending_actions`, `tool_call_logs`.
- **Migrations:** `0000_clumsy_prism.sql`, `0001_concerned_vin_gonzales.sql`, `0002_wild_puma.sql` applied to both `public` (`db:migrate`) and `nudge_test` (`db:migrate:test`).

## Multilingual Voice Architecture (Phase 3)
- **Voice Provider Boundary (`src/agent/providers/voice.types.ts`, `voice.ts`, `gemini-voice.adapter.ts`):** `VoiceProviderRegistryFactory` decouples `VoiceService` from Gemini SDK/REST details. `GeminiVoiceAdapter` handles audio transcription (via `generateText` multimodal input) and TTS synthesis (`generateContent` with `responseModalities: ["AUDIO"]` + `pcm16ToWav` 44-byte RIFF/WAVE wrapper). Optional env overrides: `AI_TRANSCRIPTION_MODEL`, `AI_TTS_MODEL`.
- **Voice Service & APIs (`src/server/services/voice.service.ts`, `/api/voice/transcribe`, `/api/voice/synthesize`):** Enforces `agentSettingsService.assertEnabled(userId)`, validates MIME types and 10 MB size limits before `file.arrayBuffer()` buffering (`LOW-01`), logs redacted metadata only (no raw audio/transcripts), and never persists audio.
- **Voice UI (`VoiceControls`, `useVoiceSession`, `voice-browser.ts`, `ChatPanel`):** Supports English (`en-IN`), Hindi (`hi-IN`), Hinglish (`hinglish`), and Marathi (`mr-IN`). Uses Web Speech API primary + `MediaRecorder` Gemini transcription fallback; puts transcript in input for review (`voiceAutoSend` off by default); speaks only final verified assistant text via Gemini TTS primary + `SpeechSynthesis` fallback (only when a matching device voice exists); provides Replay/Stop/Mute controls and graceful disabled state when speech APIs are unavailable.
- **CLI Trace & ADR:** `scripts/agent-cli.ts` (`npm run agent:cli`) runs `runAgent()` and prints step count, tool trace, and final answer. `docs/adr/001-pending-actions-confirmation.md` documents the `pending_actions` decision.
- **Phase 9 Discovery (Docs Only):** `docs/PHASE9_DISCOVERY_SPECIFICATION.md` & `docs/DECISIONS.md` (`P9-D01`, `P9-D02` approved; `P9-D03` open).

## Multilingual Intelligence & Voice Playback (2026-12-17 – 2026-12-18)
- **Multilingual Recognition (`src/lib/multilingual/recognition.ts`, re-exported via `src/agent/multilingual/`):** Separates language (`en-IN`, `hi-IN`, `mr-IN`, `hinglish`, `minglish`) from script (`latin`, `devanagari`, `mixed`), extracts proper nouns (`valo` → `Valorant`), numbers, currency, clock times, dates, and intents. Checks `ENGLISH_MARKERS` and `HINDI_ROMAN_STRONG` before Marathi inflection regex (`/^[a-z]{3,}(aych[aei]|ayla)$/`) and includes Marathi neuter `-आयचं` forms.
- **Speech Formatting & Canonical Response (`src/lib/multilingual/speech-formatter.ts`, `canonical-response.ts`):** `VoiceService.synthesize()` formats spoken output (stripping UUIDs/markdown/status labels, protecting ISO dates, localizing numbers/times/currency). `resolveResponseLanguage()` prioritizes explicit user selection (`!== "auto"`) and in `auto` mode resolves from the completed Agent response (`writtenText`), using `queryLanguage` only for non-alphabetic replies or same-family Latin-script disambiguation (`hi-IN` ↔ `hinglish`, `mr-IN` ↔ `minglish`).
- **Voice UI & Playback (`useVoiceSession`, `VoiceControls`, `SettingsModal`, `ChatPanel`):** Supports `Play/Replay`, `Pause`, `Resume`, `Stop` (`AbortController` + `playbackGenRef`), `Volume 0–100%` (`localStorage`), `minglish` language option, honest `VoiceAccent` (`en-IN` active; `en-US`/`en-GB`/`en-AU` disabled on Gemini), `MediaRecorder` fallback on `no-speech`/`aborted`, `effectiveLanguage` in `speakWithBrowserFallback()`, conversation-switch `stopAudio()`, `lastServerLanguageRef` per-turn reset, and a 20-entry synthesis cache keyed by `${language}::${voiceStyle}::${accent}::${text}`.

## Spatial Nudge Frontend (`/spatial`, `/classic`)
- **Isolated Route & Scoped Styles (`src/app/spatial/`, `src/features/spatial/styles/spatial.css`):** All spatial tokens, Liquid Glass materials (`.liquid-glass-{clear,frosted,deep,tinted,dock}`), static overhead `::before` studio sheen (no cursor-following spotlight), and `prefers-reduced-motion` / `prefers-reduced-transparency` fallbacks are scoped strictly under `.nudge-spatial`. `/classic` aliases `<HybridWorkspace />` while `/` remains unchanged.
- **3D Rig, GPU Parallax & Shared Backend (`SpatialStage`, `DepthPlane`, `MenuRail`, `SpatialTaskPanel`, `SpatialChatWindow`):** Single-`rAF` coalesced direct-ref `translate3d` parallax on `[data-depth-plane="true"]` and `.spatial-env-backdrop` (zero React re-renders, zero root CSS variable cascade, static `rotateY(-7deg)` on `SpatialChatWindow`), `+12px` base Z-offset on non-negative `DepthPlane` layers for Chromium `preserve-3d` hit-testing, centered floating horizontal `GlassDock` (`MenuRail`), and full TanStack Query + `/api/chat` + `pending_actions` + `useVoiceSession` integration.
- **Agent Crew (`src/features/spatial/lib/agents/*`, `src/features/spatial/components/agents/*`):** 3-slot crew engine (`Nova` Planner, `Bolt` Builder, +1 empty slot) persisted in `localStorage` (`nudge:spatial:agent-crew:v1`), rendered with `open-bot-avatar@0.5.2` (`fluffy` WebGL2 material with jsdom/non-WebGL2 fallback), `CreateAgentSheet` (customization + 3/3 replacement gate), `AgentPopover` (rename, pause/resume, remove), `ActivityDrawer` wired to real `/api/chat` tool outcomes, and mobile docked pill strip.
- **Vercel Serverless Timeout Config:** `export const maxDuration = 60;` configured on `/api/chat`, `/api/voice/transcribe`, and `/api/voice/synthesize`.

## Verified Quality Gates (2026-12-18)
- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`: **PASS**
- `npm.cmd run test`: **PASS** (26 files, 100 tests)
- `npx.cmd playwright test tests/e2e/spatial.spec.ts`: **PASS** (2/2 on `nudge_test` across 6 viewports + reduced-motion + parallax profile)
- `npm.cmd run test:evals`: **PASS** (2 files / 2 suites)
- `npm.cmd run test:integration`: **PASS** (6 files, 10 tests against `nudge_test`)
