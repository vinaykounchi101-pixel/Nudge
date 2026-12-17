# Playback Controls Report

**Modules:** `src/features/agent/hooks/use-voice-session.ts`, `src/features/agent/components/VoiceControls.tsx`, `src/features/agent/components/ChatPanel.tsx`

## Controls Implemented

| Control | Behaviour |
| --- | --- |
| **Play / Replay** | Synthesizes or plays cached audio for `lastVerifiedReply` without requesting mic permissions |
| **Pause** | Pauses active `HTMLAudioElement` (preserving `currentTime`) or `speechSynthesis.pause()` |
| **Resume** | Resumes from paused position via `audio.play()` or `speechSynthesis.resume()` |
| **Stop** | Increments `playbackGenRef`, stops & resets `audioElementRef`, cancels `speechSynthesis`, prevents queued/in-flight playback |
| **Volume (0%–100%)** | Range slider (`step=5`), updates `audio.volume` immediately, persisted in `localStorage` (`nudge.voice.volume`) |
| **Voice Style** | `Kore`, `Aoede`, `Puck`, `Charon` — changing style does not interrupt active playback; affects next synthesis |
| **Accent** | `en-IN` active; `en-US`, `en-GB`, `en-AU` honestly disabled (`Unsupported on Gemini`) |
| **Language** | `auto`, `en-IN`, `hi-IN`, `hinglish`, `mr-IN`, `minglish` |
| **Mute / Unmute** | Immediately stops active audio and blocks playback while muted |

## Cache Key Correctness

- Bounded in-memory LRU cache (`max 20 entries`) keyed by `${voiceLanguage}::${voiceStyle}::${voiceAccent}::${text}`.
- Changing voice, language, or accent never returns stale cached audio.
