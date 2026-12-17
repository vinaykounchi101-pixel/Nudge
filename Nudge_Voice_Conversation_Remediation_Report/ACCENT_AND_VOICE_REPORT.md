# Accent and Voice Report

**Provider:** `GeminiVoiceAdapter` (`gemini-2.5-flash-preview-tts`)

- **Voice Personality (`voiceStyle`):** `indian-neutral` (`Kore`), `warm` (`Aoede`), `clear` (`Puck`), `concise` (`Charon`) — sent via `speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`.
- **Regional Accent (`voiceAccent`):** `en-IN` supported; `en-US`, `en-GB`, `en-AU` are **not** supported by Gemini prebuilt voices and are honestly disabled (`Unsupported on Gemini`) in `VoiceControls`.
- **Separation:** Response language, voice language, voice personality (`voiceStyle`), and accent (`voiceAccent`) are tracked separately; cache key includes `${effectiveLanguage}::${voiceStyle}::${voiceAccent}::${trimmed}`.
- **Alternative Providers:** Google Cloud TTS, Azure AI Speech, ElevenLabs, and OpenAI TTS documented in `Nudge_Multilingual_Voice_Implementation_Report/VOICE_AND_ACCENT_CAPABILITY_REPORT.md` for future PO-approved integration.
