# Audio Playback Results — Nudge

**Date:** 2026-12-17  
**API Endpoint:** `POST /api/voice/synthesize` (`gemini-2.5-flash-preview-tts`)

## Playback & Validation Status Matrix

| Sample | Language | Style (`voiceName`) | 1. Synthesis Succeeded (Latest Probe) | 2. Audio Decoded & WAV Validated | 3. Chrome Playback Started | 4. Playback Completed | 5. Human Listening Evaluation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `en-IN` (`indian-neutral`) | `en-IN` | `indian-neutral` (`Kore`) | **No (`429 RATE_LIMITED`)** *(Run 1 was `200 OK`)* | **No** | **No** | **No** | **Not performed** |
| `en-IN` (`warm`) | `en-IN` | `warm` (`Aoede`) | **Not attempted** *(blocked by 429)* | **No** | **No** | **No** | **Not performed** |
| `en-IN` (`clear`) | `en-IN` | `clear` (`Puck`) | **Not attempted** *(blocked by 429)* | **No** | **No** | **No** | **Not performed** |
| `en-IN` (`concise`) | `en-IN` | `concise` (`Charon`) | **Not attempted** *(blocked by 429)* | **No** | **No** | **No** | **Not performed** |
| `hi-IN` (`indian-neutral`) | `hi-IN` | `indian-neutral` (`Kore`) | **Not attempted** *(blocked by 429)* | **No** | **No** | **No** | **Not performed** |
| `mr-IN` (`indian-neutral`) | `mr-IN` | `indian-neutral` (`Kore`) | **Not attempted** *(blocked by 429)* | **No** | **No** | **No** | **Not performed** |

## Technical Audio Validation

- **WAV Files Saved:** `0` (no genuine WAV payload received in the current probe due to `HTTP 429`).
- **WAV Header / Sample Rate / Channels / Bit Depth / Payload:** **Not verified** (blocked by `429 RATE_LIMITED`).
- **Distinction:** Playback verification and subjective human listening evaluation remain **incomplete** and **not fabricated**.
