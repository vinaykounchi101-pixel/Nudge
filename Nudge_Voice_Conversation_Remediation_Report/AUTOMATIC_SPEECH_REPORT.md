# Automatic Speech Report

**Modules:** `src/features/agent/components/ChatPanel.tsx`, `src/features/agent/hooks/use-voice-session.ts`

## Behaviour

- **When `Speak replies` (`voiceTtsEnabled`) is ON:** `ChatPanel.onFinish` verifies `!isAbort && !isDisconnect && !isError`, builds `CanonicalVoiceResponse`, and triggers `voice.speakText(canonical.spokenText, { languageOverride: canonical.resolvedLanguage, responseId: canonical.responseId, conversationId: canonical.conversationId })`.
- **No duplicate/streaming speech:** `onFinish` fires once on stream completion; `speakText` aborts any prior in-flight TTS request via `AbortController` and `playbackGenRef`.
- **When `Speak replies` is OFF:** Written responses render normally; no automatic TTS request is made, while manual `Replay` remains available.
- **Failure preservation:** If TTS fails (`429`, network, invalid payload, decoding error, or `NotAllowedError`), the written response remains intact and `voiceStatusMessage` reports the exact audio issue.
