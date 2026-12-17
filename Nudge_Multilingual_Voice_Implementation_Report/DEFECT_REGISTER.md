# Defect Register

| ID | Severity | Description | Status |
| --- | --- | --- | --- |
| `MV-DEF-01` | High | No multilingual recognition separating language vs. script (`Minglish` misclassified or unsupported) | **Resolved** (`src/lib/multilingual/recognition.ts`) |
| `MV-DEF-02` | High | Raw written markdown, UUIDs, and unlocalized numbers sent directly to TTS | **Resolved** (`src/lib/multilingual/speech-formatter.ts` + `VoiceService`) |
| `MV-DEF-03` | Medium | `agentSettings.voiceLanguage` not coordinated into `buildSystemPrompt()` | **Resolved** (`src/agent/run-agent.ts` + `prompts.ts`) |
| `MV-DEF-04` | Medium | Missing `Pause`, `Resume`, `Volume`, and generation-safe `Stop` in `useVoiceSession` / `VoiceControls` | **Resolved** (`use-voice-session.ts` + `VoiceControls.tsx`) |
| `MV-DEF-05` | Blocker (External) | `gemini-2.5-flash-preview-tts` returning `HTTP 429 RATE_LIMITED` on configured API key | **Open (Quota)** — awaiting quota reset or higher-tier key |
