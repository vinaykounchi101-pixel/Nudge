# Provider Capability Verification & Marathi TTS Recommendations (Stage 6)

**Date:** 2026-12-18  
**Configured TTS Model:** `gemini-2.5-flash-preview-tts` (`DEFAULT_GEMINI_TTS_MODEL_ID` in `src/agent/providers/gemini-voice.adapter.ts`)

---

## 1. Gemini TTS Capability & Live Probe Evidence

- **Documented Support:** Google Gemini speech generation (`gemini-2.5-flash-preview-tts`) lists both Hindi (`hi-IN`) and Marathi (`mr-IN`) among its supported multilingual locales. Prebuilt voices (`Kore`, `Aoede`, `Puck`, `Charon`) are selected via `generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`.
- **Accent & Script Caveat:** `GeminiVoiceAdapter.synthesize()` sends raw `input.text` to `v1beta/models/gemini-2.5-flash-preview-tts:generateContent`. Because Devanagari script is shared between Hindi and Marathi and Romanized text is shared across English/Hinglish/Minglish, `gemini-2.5-flash-preview-tts` infers language and accent from the text itself rather than a strict `languageCode` parameter.
- **Live Quota Probe (2026-12-18):**
  - Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent`
  - Input: `"आज माझं आजचं वेळापत्रक काय आहे?"`
  - Result: **`HTTP 429` (`RATE_LIMITED`)**
  - Exact API message:
    > `Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 10, model: gemini-2.5-flash-tts, description: Generate content requests per day limit exceeded on Free Tier. Please retry in 12h21m17.698463745s.`
- **Operational Impact:** The Free Tier cap of **10 requests per day** on `gemini-2.5-flash-tts` blocks repeated interactive voice playback and live browser audition once 10 daily requests are consumed.

---

## 2. Alternative TTS Providers with Genuine Marathi (`mr-IN`) Support

Per Stage 6, no paid provider was introduced into the codebase. Below is a comparison for Product Owner evaluation:

| Provider | Marathi (`mr-IN`) Support | Pronunciation & Mixed-Language Quality | Accent Control | Latency | Free Tier / Pricing |
|---|---|---|---|---|---|
| **Sarvam AI (Bulbul V4 Flash / V3)** | Native `mr-IN` | India-first training; strong Marathi cadence, Indian numbers, and Marathi–English code-switching | Regional Indian speaker voices | Sub-250ms first-byte (WebSocket streaming) | Signup free credits (~₹100 sandbox); pay-as-you-go ~₹2.00 / 1,000 chars |
| **Google Cloud Text-to-Speech (Neural2 / Chirp 3 HD)** | Native `mr-IN` (`languageCode: "mr-IN"`) | Clean, reliable Marathi Devanagari pronunciation; explicit `languageCode` prevents Hindi fallback | Explicit `languageCode` + named `mr-IN` voices | Low-latency REST & streaming | Permanent monthly free tier (up to 1M chars/mo Standard; Neural2/Chirp billed after free quota) |
| **Microsoft Azure Speech** | Native `mr-IN` (`mr-IN-AarohiNeural`, `mr-IN-ManoharNeural`) | Strong neural Marathi pronunciation and SSML control | Explicit `mr-IN` neural voices + SSML `<lang>` | Low-latency REST & streaming | F0 free tier: 0.5M neural chars/month |
| **ElevenLabs (Multilingual v2 / Flash)** | Multilingual model supports Marathi | Expressive prosody; can occasionally drift on regional Marathi inflections/numbers | Voice cloning / style sliders; no strict `mr-IN` phoneme lock | Low-latency Flash/Turbo tiers | Limited monthly free characters (non-commercial) |

---

## 3. Recommendations for Product Owner Approval

1. **Primary Recommendation (Best Marathi + Hinglish/Minglish Quality & Free Sandbox):** Add a **Sarvam AI** `VoiceProviderAdapter` behind `VoiceProviderRegistryFactory` for `mr-IN` / `minglish` (or all Indic TTS), while keeping `GeminiVoiceAdapter` as an option.
2. **Enterprise Cloud Alternative (Explicit `mr-IN` Locale Lock + Generous Free Tier):** Add a **Google Cloud TTS** (`mr-IN`) or **Azure Speech** (`mr-IN`) adapter behind `VoiceProviderRegistryFactory` if a permanent monthly free tier (0.5M–1M chars/mo) is preferred over Gemini's 10 req/day Free Tier limit.
3. **Next Step:** Await Product Owner approval before adding any new provider SDK, API key, or configuration variable.
