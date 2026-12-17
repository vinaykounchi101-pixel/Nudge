# Browser E2E Report (Visible Google Chrome)

**Date:** 2026-12-17  
**Target:** `http://127.0.0.1:3100` (`NUDGE_DB_TARGET=nudge_test`)  
**Browser:** Visible Google Chrome (`channel: "chrome"`, `headless: false`)

## Verified Interactions

1. **Classic Mode:** Created Minglish task (`aaj ratri 10pm valo khelaychi aahe`) and cleaned up via `DeleteTaskDialog`.
2. **Agentic Mode & Voice Controls:** Switched to `Agentic`, selected `minglish` (`Minglish (MR+EN)`), adjusted `Voice volume` (`65%`), expanded `Voice preferences`, selected `warm` (`Aoede`), and verified `Voice accent` (`en-IN` enabled; `en-US`, `en-GB`, `en-AU` disabled).
3. **Responsive Check:** `390×844` mobile viewport verified `mobileOverflow: false`.
4. **Screenshot:** `voice-controls-stage9.png`.

## Live Gemini TTS Probe Status

- **Single Controlled Probe (`POST /api/voice/synthesize`):** Returned `HTTP 429 RATE_LIMITED` (`"AI provider rate limit reached. Please wait a moment and try again."`).
- **Audible Speaker Playback & Human Listening Evaluation:** **Blocked / Not performed** due to Gemini TTS daily quota exhaustion (no mocked audio substituted).
