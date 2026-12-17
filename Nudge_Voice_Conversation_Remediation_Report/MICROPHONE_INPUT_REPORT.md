# Microphone Input Report

**Modules:** `src/features/agent/hooks/use-voice-session.ts`, `src/features/agent/utils/voice-browser.ts`

## Fixes Applied

- **On-demand permission:** Microphone access (`navigator.mediaDevices.getUserMedia` / `SpeechRecognition`) is requested only when the user clicks the microphone button.
- **Resilient Fallback:** `startListening()` falls back to `MediaRecorder` + `POST /api/voice/transcribe` (Gemini multimodal transcription) on `service-not-allowed`, `network`, `no-speech`, and `aborted` errors when `MediaRecorder` is supported.
- **Error Handling:** `not-allowed` permission denials, empty audio blobs, and transcription failures set clear, honest status messages without blocking typed chat.
- **Physical Microphone Limitation:** Automated browser runs without a physical microphone cannot capture live human speech; physical mic capture requires interactive user-device testing.
