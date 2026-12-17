# Supported Voices and Languages — Nudge

Inspected from `src/validation/voice.schema.ts`, `src/agent/providers/gemini-voice.adapter.ts`, and `src/features/agent/components/VoiceControls.tsx`.

## 1. Selectable Languages (`VOICE_LANGUAGES`)

| Value | UI Label | Notes |
| --- | --- | --- |
| `auto` | `Auto (IN)` | Default auto-detection for Indian English, Hindi, Hinglish, Marathi. |
| `en-IN` | `English (IN)` | Only English locale exposed in Nudge. |
| `hi-IN` | `Hindi (हिन्दी)` | Hindi (Devanagari). |
| `hinglish` | `Hinglish` | Hindi + English in Latin script. |
| `mr-IN` | `Marathi (मराठी)` | Marathi (Devanagari). |

> **Important Distinction:** Nudge does **not** expose separate `en-US`, `en-GB`, or `en-AU` accent selectors. Only `en-IN` is selectable for English.

## 2. Selectable Voice Styles & Gemini Prebuilt Voices (`VOICE_STYLES`)

| `voiceStyle` | UI Label | Gemini Prebuilt `voiceName` | Category |
| --- | --- | --- | --- |
| `indian-neutral` | `Indian Neutral` | `Kore` | Voice personality / style |
| `warm` | `Warm` | `Aoede` | Voice personality / style |
| `clear` | `Clear` | `Puck` | Voice personality / style |
| `concise` | `Concise` | `Charon` | Voice personality / style |

- **Output Format:** Gemini returns `audio/L16;rate=24000` (16-bit signed little-endian PCM), which `GeminiVoiceAdapter.synthesize()` wraps into a 44-byte RIFF/WAVE header (`audio/wav`).
