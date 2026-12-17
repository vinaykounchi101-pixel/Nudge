# Remaining Issues & Blockers — Nudge

**Date:** 2026-12-17

## Primary Blocker: Gemini TTS Quota Exhaustion (`HTTP 429 RATE_LIMITED`)

- **Observed:** A single controlled `POST /api/voice/synthesize` request to `gemini-2.5-flash-preview-tts` returned `HTTP 429` (`{"error":{"code":"RATE_LIMITED","message":"AI provider rate limit reached. Please wait a moment and try again."}}`).
- **Impact:** Prevents generating, WAV-validating, saving, and playing the 6 supported samples (`en-IN` × 4 voices `Kore`/`Aoede`/`Puck`/`Charon`, `hi-IN` × `Kore`, `mr-IN` × `Kore`) in visible Google Chrome.

## What Is Needed to Resume

1. **Wait for quota reset** on the configured Google AI Studio key (free-tier `gemini-2.5-flash-preview-tts` RPD typically resets at midnight Pacific Time), **OR**
2. **Use a higher-tier / alternate Google AI Studio key** with available `gemini-2.5-flash-preview-tts` quota in `.env`.
3. Once quota is available, run **one** controlled probe to confirm `200 OK`, then execute the headed Chrome playback runner (which reads `json.audioBase64`, validates the 44-byte RIFF/WAVE header, sample rate, channels, bit depth, and non-zero payload, saves the `.wav` files, and plays each sample sequentially through your speakers).

## Other Known Limitations & Findings

- **Locale Scope:** Nudge exposes `en-IN`, `hi-IN`, `hinglish`, `mr-IN`, and `auto` in `VOICE_LANGUAGES`, and 4 voice styles (`Kore`, `Aoede`, `Puck`, `Charon`). It does **not** expose `en-US`, `en-GB`, or `en-AU` locale selectors.
- **Pre-existing Crawl Findings:** `GET /api/tasks?status=pending&sortBy=dueDate&sortOrder=asc&dueAfter=...` returned `400 Bad Request` during Today view load, and `/favicon.ico` returned `404 Not Found`.
