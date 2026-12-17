# Auto Language-Aware Voice & Marathi Remediation — Root Cause Analysis

**Date:** 2026-12-18  
**Scope:** Stages 1–5 (Language Resolution Trace, Auto Mode Routing, Explicit Language Preservation, Marathi & Mixed-Language Recognition/Formatting)

---

## 1. End-to-End Trace (Stage 1)

1. **User Input (`ChatPanel.tsx` / `use-voice-session.ts`):** Captures typed text or transcribed speech.
2. **Input Recognition (`src/agent/run-agent.ts`):** Runs `recognizeMultilingualInput(trimmedMessage)` on the user's prompt and emits `x-detected-language` in the initial HTTP stream headers before the assistant completes its response.
3. **Agent Response Generation (`src/agent/run-agent.ts`):** Streams the final assistant text (`verifiedText` in `ChatPanel.tsx` `onFinish`).
4. **Canonical Response Creation (`src/lib/multilingual/canonical-response.ts`):** `buildCanonicalVoiceResponse()` calls `resolveResponseLanguage()` and `formatTextForSpeech()`.
5. **Speech Formatting (`src/lib/multilingual/speech-formatter.ts`):** Strips UUIDs/markdown/status metadata and localizes numbers, currency, and clock times for the resolved language.
6. **TTS Request (`src/features/agent/hooks/use-voice-session.ts` -> `POST /api/voice/synthesize` -> `src/server/services/voice.service.ts`):** Sends `canonical.spokenText` and `languageOverride: canonical.resolvedLanguage` (or explicit `voiceLanguage`).
7. **Gemini Synthesis (`src/agent/providers/gemini-voice.adapter.ts`):** Calls `gemini-2.5-flash-preview-tts:generateContent` with `responseModalities: ["AUDIO"]`.

---

## 2. Confirmed Root Causes

### Root Cause 1 — `resolveResponseLanguage()` Short-Circuited on `queryLanguage` in Auto Mode
- **Location:** `src/lib/multilingual/canonical-response.ts` (`resolveResponseLanguage`) & `src/features/agent/components/ChatPanel.tsx`
- **Defect:** In `auto` mode, `resolveResponseLanguage()` checked `if (params.queryLanguage) return params.queryLanguage;` **before** analyzing `params.writtenText` (the completed Agent response). Because `ChatPanel.tsx` passed `lastServerLanguageRef.current ?? lastQueryLanguageRef.current` (from the user input / prior turn), the actual completed Agent response language was ignored whenever `queryLanguage` was present.
- **Secondary Defect:** `ChatPanel.tsx` did not reset `lastServerLanguageRef.current` before submitting a new message, allowing stale language headers to leak across turns.
- **Fix:**
  - Updated `resolveResponseLanguage()` so `explicitLanguage !== "auto"` always overrides detection, while `auto` mode resolves from `recognizeMultilingualInput(params.writtenText)` (only using `queryLanguage` when `writtenText` has no alphabetic/Devanagari characters, or to disambiguate Latin-script `hi-IN` ↔ `hinglish` and `mr-IN` ↔ `minglish`).
  - Reset `lastServerLanguageRef.current = null` on message submit, auto-send, and retry in `ChatPanel.tsx`.

### Root Cause 2 — Marathi Inflection Regex Matched English `"have"`
- **Location:** `src/lib/multilingual/recognition.ts`
- **Defect:** The Marathi verb-inflection regex `/^[a-z]+(aych[aei]|ayla|av[aei])$/` matched the English word `"have"` (ending in `ave`), adding `marathiScore += 3` to English responses such as `"You have 2 tasks today: Buy milk at 5 PM."` and misclassifying them as `"minglish"`.
- **Fix:**
  - Added common English words (`you`, `have`, `has`, `had`, `can`, `will`) to `ENGLISH_MARKERS`.
  - Checked `ENGLISH_MARKERS.has(token)` and `HINDI_ROMAN_STRONG.has(token)` before the Marathi inflection regex, and tightened the inflection regex to `/^[a-z]{3,}(aych[aei]|ayla)$/`.

### Root Cause 3 — Marathi Neuter `-आयचं` and Romanized Markers Missing
- **Location:** `src/lib/multilingual/recognition.ts`
- **Defect:** Marathi neuter forms (`खेळायचं`, `करायचं`, `आणायचं`, `जायचं`) and Romanized markers (`aanayche`, `daha`, `akra`) were missing from `MARATHI_DEVANAGARI_MARKERS` and `MARATHI_ROMAN_STRONG`.
- **Fix:** Added these markers (plus `gyarah` in `HINDI_ROMAN_STRONG`) without adding shared Hindi/Marathi words.

### Root Cause 4 — Browser TTS Fallback Ignored `effectiveLanguage` in Auto Mode
- **Location:** `src/features/agent/hooks/use-voice-session.ts` (`speakWithBrowserFallback`)
- **Defect:** `speakWithBrowserFallback()` passed `voiceLanguage` (`"auto"`, which maps to `"en-IN"`) to `findSuitableDeviceVoice()` instead of `effectiveLanguage` (`options?.languageOverride ?? voiceLanguage`).
- **Fix:** Updated `speakWithBrowserFallback(trimmed, effectiveLanguage)` to use the resolved `effectiveLanguage`.
