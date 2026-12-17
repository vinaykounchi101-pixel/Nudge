# Transcription & Recognition Report

**Modules:** `src/lib/multilingual/recognition.ts`, `src/agent/providers/gemini-voice.adapter.ts`, `src/app/api/voice/transcribe/route.ts`

## Capabilities Verified

- Distinguishes **language** (`en-IN`, `hi-IN`, `mr-IN`, `hinglish`, `minglish`) from **script** (`latin`, `devanagari`, `mixed`).
- Preserves original mixed-language input and proper nouns (`valo` → `Valorant`, `YouTube`, `Google`, `iPhone`).
- `GeminiVoiceAdapter.buildTranscriptionPrompt` updated to include `minglish` and preserve proper nouns without translating scripts.
- Propagates `detectedLanguage` from `/api/voice/transcribe` into `ChatPanel` via `onTranscriptReady(transcript, shouldAutoSend, detectedLanguage)`.
