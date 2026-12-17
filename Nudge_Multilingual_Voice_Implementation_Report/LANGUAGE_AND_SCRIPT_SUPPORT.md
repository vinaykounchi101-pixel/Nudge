# Language and Script Support

**Schema (`src/validation/voice.schema.ts`):**
`VOICE_LANGUAGES = ["auto", "en-IN", "hi-IN", "hinglish", "mr-IN", "minglish"]`

| Language Option | UI Label | Supported Scripts | Priority Rule |
| --- | --- | --- | --- |
| `auto` | `Auto (IN)` | Latin, Devanagari, Mixed | Priority 2: Matches detected query language while preserving task wording |
| `en-IN` | `English (IN)` | Latin | Priority 1: Explicit English response |
| `hi-IN` | `Hindi (हिन्दी)` | Devanagari, Romanized | Priority 1: Explicit Hindi response |
| `hinglish` | `Hinglish` | Latin, Mixed | Priority 1: Explicit Hinglish response |
| `mr-IN` | `Marathi (मराठी)` | Devanagari, Romanized | Priority 1: Explicit Marathi response |
| `minglish` | `Minglish (MR+EN)` | Latin, Mixed | Priority 1: Explicit Minglish response |

- **BCP-47 Mapping (`src/features/agent/utils/voice-browser.ts`):** `minglish` maps to `mr-IN` for Web Speech / browser fallback; `hinglish` maps to `en-IN`.
