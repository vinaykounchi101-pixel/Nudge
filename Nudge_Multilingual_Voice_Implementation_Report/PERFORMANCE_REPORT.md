# Performance & Reliability Report

## Latency & Resource Management

- **Recognition (`recognizeMultilingualInput`):** Pure deterministic in-memory tokenization & regex/marker scoring (<1 ms per input; zero network overhead).
- **Speech Formatting (`formatTextForSpeech`):** Pure string/number localization (<1 ms per response).
- **Synthesis Caching (`useVoiceSession`):** Bounded 20-entry in-memory `Map` keyed by `${voiceLanguage}::${voiceStyle}::${voiceAccent}::${text}` prevents duplicate network calls for identical replays while guaranteeing zero stale audio across voice/language/accent changes.
- **Resource Cleanup:** `stopAudio()` increments `playbackGenRef`, resets `HTMLAudioElement.currentTime = 0`, nulls `audioElementRef`, and cancels `window.speechSynthesis` on unmount or stop.
- **TTS Provider Latency:** Live `gemini-2.5-flash-preview-tts` synthesis is currently blocked by `HTTP 429 RATE_LIMITED` on the configured key.
