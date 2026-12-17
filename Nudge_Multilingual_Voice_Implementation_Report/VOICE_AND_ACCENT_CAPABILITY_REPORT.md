# Voice and Accent Capability Report

**Provider:** `GeminiVoiceAdapter` (`gemini-2.5-flash-preview-tts`)

## Verified Capabilities

| Property | Supported Options | Provider Mechanism |
| --- | --- | --- |
| Voice Personality (`voiceStyle`) | `indian-neutral` (`Kore`), `warm` (`Aoede`), `clear` (`Puck`), `concise` (`Charon`) | `prebuiltVoiceConfig.voiceName` |
| Regional Accent (`voiceAccent`) | `en-IN` (Indian English) | Default / supported |
| `en-US`, `en-GB`, `en-AU` | **Not supported** on Gemini prebuilt voices | Disabled in UI (`Unsupported on Gemini`) |

## Alternative Provider Comparison (For PO Review — Not Integrated)

| Provider | Regional English Accents (`en-IN`, `en-US`, `en-GB`, `en-AU`) | Hindi & Marathi | Free Tier / Pricing |
| --- | --- | --- | --- |
| **Google Cloud TTS** | Yes (dedicated `en-IN`, `en-US`, `en-GB`, `en-AU` WaveNet/Neural2 voices) | Yes (`hi-IN`, `mr-IN`) | 1M–4M chars/mo free tier |
| **Azure AI Speech** | Yes (explicit locale + neural voice styles) | Yes (`hi-IN`, `mr-IN`) | 0.5M chars/mo free tier (F0) |
| **ElevenLabs** | Multilingual v2 / voice cloning | Hindi supported; Marathi variable | 10k chars/mo free tier |
| **OpenAI TTS** | Voice-based (`alloy`, `echo`, `nova`, etc.), no explicit locale flag | Multilingual, no explicit `mr-IN` selector | Pay-per-use (~$15/1M chars) |

**Recommendation:** Keep `VoiceProviderAdapter` boundary as-is; if explicit `en-US`/`en-GB`/`en-AU` accents are required, add a `GoogleCloudTtsAdapter` behind `VoiceProviderRegistryFactory` after PO approval.
