# Nudge — Repository Session Memory

**Last Updated:** 2026-12-18

## Environment & Tooling Notes (Windows)
- PowerShell execution policy blocks `npm.ps1` / `npx.ps1`; always invoke `npm.cmd` and `npx.cmd`.
- Node.js `v24.19.0`, npm `11.17.0` installed.
- `.env` is used locally (git-ignored); `.env.local` does not exist. Never read, print, or commit `.env*` files.
- `drizzle.config.ts` points to `["./src/lib/db/schema/tasks.ts", "./src/lib/db/schema/agent.ts"]` while `nudgeTest*` schema definitions live in `src/lib/db/schema/nudge-test.ts` so `db:generate` emits clean `public`-only migrations and `db:migrate:test` qualifies them for `nudge_test`.
- Playwright Chromium (`chromium-1259`) is installed locally for E2E tests (`tests/e2e/tasks.spec.ts`, `tests/e2e/agent.spec.ts`, `tests/e2e/voice.spec.ts`); `playwright.config.ts` uses `workers: 1` so specs do not race on the shared `local-user` `agent_settings` row.

## Standing Rules & Conventions
- Follow all 9 user mandatory rules in `AGENTS.md` (`"Roger That"` / `"Over n Out"`, `"hi"` / `"bye"` → `"Signing off"`, never touch `.env`, never hardcode).
- ESLint `no-restricted-imports` in `src/agent/tools/*` blocks even type-only imports from `@/lib/db/*`; use structural interfaces in tool helpers.
- `src/lib/env/index.ts` normalizes empty-string optional AI env vars (`AI_MODEL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GEMINI_API_KEY`) to `undefined` so leaving an unused key blank in `.env` does not fail startup.
- Google AI Studio deprecated `gemini-2.5-flash` for new users (HTTP 404); live smoke tests pass with `AI_MODEL=gemini-3.5-flash-lite` (run via `node --env-file-if-exists=.env --env-file-if-exists=.env.local ./node_modules/vitest/vitest.mjs run tests/live`).
- In E2E tests for `AgentToggleControl`, wait for `toBeEnabled()` before reading `aria-checked` so initial query loading state does not race with the persisted value.

## Current Project State (2026-12-16)
- **Phase 0:** Closed & pushed (`26834a3`).
- **Phase 1 (1A + 1B):** Complete & committed (`f5c770b`).
- **Phase 2 (Complete Agentic AI Implementation + Live Gemini Smoke Test):** Complete (`a6c546b`).
- **Phase 3 (Multilingual Voice & Remaining v1 Traceability):** **100% Complete**, `LOW-01` remediated (upload MIME/size pre-validation before `file.arrayBuffer()`), `LOW-02` live Gemini TTS (`gemini-2.5-flash-preview-tts`) and live Gemini transcription (`gemini-3.5-flash-lite`) verified, and all quality gates passed: `format:check`, `typecheck`, `lint`, `test` (19 files / 65 tests), `test:evals` (2 files: 32 agent + 6 voice eval cases), `test:integration` (5 files / 8 tests against `nudge_test`), Playwright E2E (3 tests with `workers: 1`), and `build`. Migration `0002_wild_puma.sql` applied to both `public` and `nudge_test`. Final audit report: `docs/audits/NUDGE_PHASE3_FINAL_ACCEPTANCE_REPORT.md` (**PASS**).
- **Core Readiness Audit & `AUD-AGENT-04` Live Gemini Remediation (2026-12-16):** `docs/audits/NUDGE_CORE_PRODUCT_READINESS_AUDIT.md` and `docs/audits/NUDGE_LIVE_GEMINI_AGENT_ACCURACY_REPORT.md` completed. Fixed `createTask` `dueDate` double-parsing (`src/agent/tools/create-task.ts`) and prompt partial-omission honesty (`src/agent/prompts.ts`); live Gemini retest on `nudge_test` achieved `9/9 (100%)` across all accuracy & safety metrics (**PASS**).
- **Final Core TODO + Agent P1–P3 Remediation & Acceptance (2026-12-16):** Completed `AUD-AGENT-03`, `AUD-HYBRID-03`, `AUD-HYBRID-04`, `AUD-VOICE-02`, `AUD-HYBRID-02`, `AUD-UI-01`, and `AUD-CLASSIC-02`. Verified `format:check`, `lint`, `typecheck`, `test` (19 files / 70 tests), `test:evals`, `test:integration` (5 files / 8 tests on `nudge_test`), and `build`. Playwright E2E `NOT RUN` because `localhost:3000` writes to `public`. Report: `docs/audits/NUDGE_CORE_PRODUCT_FINAL_ACCEPTANCE_REPORT.md`.
- **Phase 9 (Projects, Goals & Milestones — Discovery Only):** `docs/PHASE9_DISCOVERY_SPECIFICATION.md` created; `P9-D01` & `P9-D02` recorded in `docs/DECISIONS.md`; `P9-D03` (Milestone model) remains **NOT DECIDED**. No code or migrations started.
- **Frontend Design Handoff & Dark Graphite Verification (2026-12-17):** Extracted `docs/Nudge_Antigravity_Frontend_Handoff.zip` into `docs/Nudge_Antigravity_Frontend_Handoff/`. Implemented Light default + Dark Graphite (`#101114`/`#17191E`/`#1E2026`/`#262930`) semantic tokens (`ThemeProvider` + `data-theme`), App Shell (`Sidebar`, `TopBar`, `MobileNav`), `TaskProgressCard`, `DateStrip`, `QuickAddTask`, and `SettingsModal` while omitting discovery-gated modules (`Projects`, `Goals`, `Habits`, `Notes`, `Inbox`). Fixed mobile `ChatPanel` height (`h-[calc(100dvh-16.5rem)]`), `TaskItem` mobile touch targets (`40×40`), and `pb-20` bottom clearance. Verified `format:check`, `lint`, `typecheck`, `test` (19 files / 70 tests), `test:evals` (2 files / 2 tests), `test:integration` (5 files / 8 tests on `nudge_test`), `build`, and 8 Playwright screenshots in `Nudge_UI_Review/` (mocked `/api/*`, zero DB writes).
- **Autonomous QA & Test Automation Closure (2026-12-17):**
  - Remediated `DEF-01` (tablet `768px–1023px` `MobileNav` `lg:hidden` + `pb-20 lg:pb-0`) and `DEF-02` (`44×44` mobile touch targets in `TopBar`, `TaskItem`, `ConversationSidebar`).
  - Confirmed `ENOTFOUND aws-0-ap-south-1.pooler.supabase.com` occurs only inside the offline terminal sandbox (`BypassSandbox: false`); `db:preflight:test`, `test:integration`, and `test:e2e` must run with `BypassSandbox: true`.
  - Added `NUDGE_DB_TARGET=nudge_test` in `src/lib/env/index.ts` & `src/lib/db/index.ts` so `playwright.config.ts` `webServer` (`127.0.0.1:3100`) targets `nudge_test` exclusively without touching `public`.
  - Remediated legacy `tests/e2e/agent.spec.ts` (`SettingsModal` toggle + `"AI Agent is disabled"` banner) and `tests/e2e/tasks.spec.ts` (`MobileNav` `Today` + `Filters` status group); all `105` checks (`70` unit/agent + `2` eval suites + `10` integration + `23` E2E) pass.
- **Multilingual Intelligence & Voice Conversation Remediation (2026-12-17):**
  - Added `src/lib/multilingual/{recognition,speech-formatter,canonical-response}.ts` (pure `src/lib/*` so `VoiceService` respects `eslint.config.mjs` layer boundaries while `src/agent/multilingual/*` re-exports them).
  - Added `minglish` to `VOICE_LANGUAGES` (no DB migration needed since `voice_language` is `text`), `x-detected-language` header in `runAgent()`, `AbortController` + `playbackGenRef` + `Pause`/`Resume`/`Volume` in `useVoiceSession`, honest `VoiceAccent` disabled options (`en-US`/`en-GB`/`en-AU`), and `MediaRecorder` fallback on `no-speech`/`aborted`.
  - Verified `lint`, `typecheck`, `test` (23 files / 86 tests), `test:evals` (2/2), `test:integration` (6 files / 10 tests on `nudge_test`), `build`, and visible Chrome UI checks. Live Gemini TTS speaker audition hit `HTTP 429 RATE_LIMITED` on `gemini-2.5-flash-preview-tts` (reports in `Nudge_Live_Browser_Voice_Audit/`, `Nudge_Multilingual_Voice_Implementation_Report/`, `Nudge_Voice_Conversation_Remediation_Report/`).
  - Note: Running `npm run build` while `next dev` is running invalidates dev `.next` CSS/JS chunks; always clear `.next` and restart dev servers after `next build`.
- **Auto Language-Aware Voice & Marathi Remediation (2026-12-18):**
  - Fixed `resolveResponseLanguage()` (`src/lib/multilingual/canonical-response.ts`) so `auto` mode resolves from `writtenText` (completed Agent response) rather than short-circuiting on `queryLanguage`.
  - Fixed `recognition.ts` Marathi inflection regex (`/^[a-z]+(aych[aei]|ayla|av[aei])$/` was matching English `"have"`); tightened to `/^[a-z]{3,}(aych[aei]|ayla)$/` and checked `ENGLISH_MARKERS` first.
  - Updated `speakWithBrowserFallback()` (`use-voice-session.ts`) to use `effectiveLanguage` and `ChatPanel.tsx` to reset `lastServerLanguageRef` per turn.
  - Verified `test` (24 files / 92 tests including `tests/unit/auto-language-voice.test.ts`), `test:evals` (2/2), `lint`, `typecheck`, `test:integration` (6 files / 10 tests on `nudge_test`), and `build`.
  - Live `gemini-2.5-flash-preview-tts` probe hit `HTTP 429` (`generate_content_free_tier_requests` limit: 10 req/day, retry ~12h21m). Report & alternative Marathi TTS comparison in `Nudge_Auto_Language_Marathi_Voice_Report/`.
- **Vercel Readiness & Spatial Nudge `/spatial` (2026-12-18):**
  - Added `export const maxDuration = 60;` to `/api/chat`, `/api/voice/transcribe`, and `/api/voice/synthesize` (`e96d49d`).
  - Extracted `Nudge_Spatial_Liquid_Glass_Antigravity_Handoff_v2.zip` locally (excluded from `eslint.config.mjs`, `tsconfig.json`, and Git) and implemented isolated `/spatial` + `/classic` routes (`404aa88`, refined in working tree).
  - Key technical finding: inside Chromium `preserve-3d` tilting rigs (`SpatialStage`), `z: 0` `DepthPlane`s can lose hit-testing; offsetting `DEPTH[layer] >= 0` by `+12px` in `DepthPlane.tsx` keeps all interactive panels cleanly clickable during 3D parallax.
  - Verified `lint`, `typecheck`, `test` (26 files, 96/96), `build`, and `tests/e2e/spatial.spec.ts` (2/2 on `nudge_test`).
- **Spatial Refinements, Agent Crew (`open-bot-avatar@0.5.2`) & GPU Parallax (2026-12-18 Night):**
  - Removed cursor-following spotlight (`--spatial-gx`/`--spatial-gy`) and spring inertia; kept static overhead glass sheen (`73679b4`).
  - Installed `open-bot-avatar@0.5.2` and integrated 3-slot **Agent Crew** (`Nova` + `Bolt` + `+ Create agent`) with `CreateAgentSheet`, `AgentPopover`, `ActivityDrawer`, `AgentCrewLayer` (rendered outside `<SpatialStage>`'s `preserve-3d` rig so `position: fixed` overlays stay viewport-anchored), and truthful `/api/chat` tool-call activity tracking (`11b47a5`, `a21e034`).
  - Replaced the vertical left rail with a centered horizontal floating `GlassDock` (`MenuRail`), and refactored `SpatialStage` + `DepthPlane` to single-`rAF` coalesced per-plane `translate3d` transforms (avoiding `preserve-3d` parent rotation re-blurring on every pointer event) (`dc43979`).
  - Verified `lint`, `typecheck`, `test` (26 files, 100/100), `build`, and `tests/e2e/spatial.spec.ts` (2/2 on `nudge_test`).
- **Next:** Awaiting `gemini-2.5-flash-preview-tts` quota reset (or PO approval for Sarvam AI / Google Cloud TTS / Azure Speech) for live Chrome speaker audition, PO acceptance for Phase 3, and discovery sign-off (`P9-D03`) for Phase 9.
