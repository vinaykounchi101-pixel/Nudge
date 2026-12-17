# Text & Voice Consistency Report

**Modules:** `src/lib/multilingual/canonical-response.ts`, `src/lib/multilingual/speech-formatter.ts`, `src/features/agent/components/ChatPanel.tsx`

## Single Canonical Response (`CanonicalVoiceResponse`)

- Every completed assistant turn builds one `CanonicalVoiceResponse`:
  - `responseId`, `conversationId`, `writtenText`, `spokenText`, `resolvedLanguage`, `voiceStyle`, `voiceAccent`.
- `spokenText` is derived deterministically from `writtenText` via `formatTextForSpeech(writtenText, resolvedLanguage)`:
  - No second LLM call is made for speech.
  - Protects ISO dates (`YYYY-MM-DD`), localizes numbers/times/currency in `resolvedLanguage`, preserves proper nouns (`Valorant`), and strips UUIDs/markdown/status metadata.
- Switching conversations (`onSelect`) or submitting a new message (`handleSubmit` / `handleRetry` / auto-send transcript) calls `voice.stopAudio()` and clears `lastCanonicalReply` on conversation switch.
