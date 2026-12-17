# Architecture Audit — Multilingual Intelligence & Voice Pipeline

**Date:** 2026-12-17  
**Status:** Complete (No DB schema changes, no new dependencies, all ESLint layer boundaries preserved)

## Layer Separation Implemented

1. **Layer 1 — Recognition (`src/lib/multilingual/recognition.ts`, re-exported via `src/agent/multilingual/recognition.ts`):**
   - Pure deterministic classifier & entity extractor separating **language** (`en-IN`, `hi-IN`, `mr-IN`, `hinglish`, `minglish`) from **script** (`latin`, `devanagari`, `mixed`).
   - Extracts proper nouns (`Valorant`, `YouTube`, `Google`, `iPhone`), numbers, currency, clock times, and dates.
2. **Layer 2 — Task Understanding (`src/agent/tools/*` + `src/server/services/task.service.ts`):**
   - Preserved existing 7 approved `userId`-scoped tools and `pending_actions` confirmation safety unchanged.
3. **Layer 3 — Response Generation (`src/agent/run-agent.ts` + `src/agent/prompts.ts`):**
   - `runAgent()` injects `preferredVoiceLanguage` and `recognition` into `AgentContext` (`src/agent/core/context/index.ts`).
   - `buildSystemPrompt()` enforces Priority 1 (explicit language selection) and Priority 2 (Auto mode query-language matching + task-language & proper-noun preservation).
4. **Layer 4 — Speech Formatting (`src/lib/multilingual/speech-formatter.ts` + `src/server/services/voice.service.ts`):**
   - `VoiceService.synthesize()` runs `formatTextForSpeech(parsed.text, parsed.language)` before calling `VoiceProviderAdapter.synthesize()`, keeping written responses rich while stripping UUIDs/markdown/status metadata and localizing numbers/times for speech.
5. **Layer 5 — Voice Synthesis (`src/agent/providers/gemini-voice.adapter.ts`):**
   - Provider-neutral `VoiceProviderAdapter` maintained; `buildTranscriptionPrompt` updated to include `minglish`.
6. **Layer 6 — Playback (`src/features/agent/hooks/use-voice-session.ts` + `VoiceControls.tsx`):**
   - Full Play/Replay, Pause, Resume, Stop (with generation-token cancellation), Volume (`0%–100%`), Voice, Accent, and Language controls, plus synthesis cache keyed by `${language}::${voiceStyle}::${accent}::${text}`.

## Defects Identified & Remediated

- `VoiceService` cannot import `@/agent/*` due to `eslint.config.mjs` `no-restricted-imports`; resolved by placing pure multilingual utilities in `src/lib/multilingual/` with re-exports in `src/agent/multilingual/`.
- No DB schema changes were required because `agent_settings.voice_language` and `voice_style` are `text` columns.
