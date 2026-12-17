# Playback Report

**Modules:** `src/features/agent/hooks/use-voice-session.ts`, `src/features/agent/components/VoiceControls.tsx`

- **Controls:** `Play/Replay`, `Pause`, `Resume`, `Stop`, `Volume (0%–100%)`, `Mute/Unmute`.
- **Cancellation & Non-Overlap:** `stopAudio()` aborts any in-flight `/api/voice/synthesize` HTTP request (`AbortController`), increments `playbackGenRef`, pauses & resets `audioElementRef.currentTime = 0`, and cancels `window.speechSynthesis`.
- **Failure Handling:** Handles `NotAllowedError` (autoplay blocked → `"Autoplay blocked by browser. Click Replay to hear response."`), `AbortError`, invalid audio payload, `audio.onerror` decoding errors, and `429 RATE_LIMITED` without ever faking success or substituting mocked audio.
