# Browser E2E Report (Visible Google Chrome)

**Date:** 2026-12-17  
**Target:** `http://127.0.0.1:3100` (`NUDGE_DB_TARGET=nudge_test`)  
**Browser:** Visible Google Chrome (`channel: "chrome"`, `headless: false`)

## Results

- **Agentic UI & Controls:** Switched to Agentic mode, selected `auto` voice language, enabled `Read replies aloud`, submitted `"What is my schedule today?"`, zero `pageErrors`.
- **Live Gemini TTS Probe (`POST /api/voice/synthesize`):** Returned `HTTP 429` (`RATE_LIMITED`: `"AI provider rate limit reached. Please wait a moment and try again."`).
- **Physical Microphone & Speaker Audible Verification:**
  1. Microphone capture: Not testable automatically without a physical mic device; fallback/error paths verified in unit tests.
  2. TTS synthesis / Audio decoding / Playback start & completion / Human audible verification: **Blocked by Gemini TTS `429` quota exhaustion** (no mocked audio substituted).
