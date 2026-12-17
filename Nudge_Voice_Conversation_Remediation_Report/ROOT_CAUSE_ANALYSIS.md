# Root Cause Analysis — End-to-End Voice Conversation Remediation

**Date:** 2026-12-17

## Identified Defects & Exact Root Causes

1. **Mic speech did not reliably produce a spoken Agent response:**
   - `useVoiceSession.startListening()` did not fall back to `MediaRecorder` + Gemini `/api/voice/transcribe` when Web Speech API returned `no-speech` or `aborted` on mixed-language input.
   - `handleTranscriptReady` did not stop prior audio before auto-sending, and `onTranscriptReady` did not propagate `detectedLanguage`.
2. **Agent wrote a response but sometimes did not speak it:**
   - `ChatPanel.onFinish` did not guard against aborted/errored/disconnected streams or bind responses to a `CanonicalVoiceResponse` object, and `speakText` lacked explicit `NotAllowedError` / invalid-payload error reporting when browser fallback was unavailable.
3. **Written vs. spoken responses diverged or mismatched languages:**
   - `VoiceService.synthesize()` re-ran language detection independently when `language === "auto"`, rather than receiving the resolved language from the Agent's single canonical response (`x-detected-language` / `CanonicalVoiceResponse`).
   - `formatTextForSpeech()` did not protect ISO dates (`YYYY-MM-DD`) before standalone number replacement.
4. **Regional accent selection (`en-US`, `en-GB`, `en-AU`):**
   - `GeminiVoiceAdapter` (`gemini-2.5-flash-preview-tts`) only supports `prebuiltVoiceConfig.voiceName` (`Kore`, `Aoede`, `Puck`, `Charon`) and does not support regional English accent flags. Unsupported accents are now honestly disabled in UI.
5. **Synchronization & overlapping audio:**
   - Switching conversations (`ConversationSidebar.onSelect`) or submitting a new message did not cancel in-flight `/api/voice/synthesize` fetches or stop active audio. Fixed via `AbortController` + `playbackGenRef` + `voice.stopAudio()` on turn/conversation changes.
