# Multilingual Recognition Report

**Module:** `src/lib/multilingual/recognition.ts` (`recognizeMultilingualInput`)

## Capabilities Implemented

- **Sentence-level weighted scoring** across Devanagari markers, Romanized Marathi verb inflections (`-aycha`/`-aychi`/`-ayche`), Romanized Hindi auxiliaries, and English vocabulary.
- **Language vs. Script separation:**
  - `aaj ratri valo khelaychi aahe` → `primaryLanguage: "minglish"`, `secondaryLanguages: ["en-IN", "mr-IN"]`, `script: "latin"`, `properNouns: ["Valorant"]`, `dates: ["aaj"]`.
  - `aaj majha velapatrak kay aahe` → `primaryLanguage: "mr-IN"`, `script: "latin"`.
  - `आज माझं वेळापत्रक काय आहे?` → `primaryLanguage: "mr-IN"`, `script: "devanagari"`, `intent: "query_schedule"`.
  - `kal subah 11am groceries lana hai` → `primaryLanguage: "hinglish"`, `script: "latin"`, `times: [{ hour24: 11, minute: 0, meridiem: "am" }]`.
  - `आज रात्री Valorant खेळायची आहे` → `primaryLanguage: "minglish"`, `script: "mixed"`, `properNouns: ["Valorant"]`.

## Test Verification

- Verified in `tests/unit/multilingual-recognition.test.ts` (`5/5` tests passing).
