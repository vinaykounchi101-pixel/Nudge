# Language Synchronization Report

**Modules:** `src/lib/multilingual/canonical-response.ts`, `src/agent/run-agent.ts`, `src/agent/prompts.ts`

## Single Language-Resolution Policy (`resolveResponseLanguage`)

1. **Priority 1 — Explicit selection:** If `voiceLanguage !== "auto"`, both written response (`buildSystemPrompt`) and spoken response (`buildCanonicalVoiceResponse`) use `voiceLanguage`.
2. **Priority 2 — Auto mode:** Uses the detected query language (`recognition.primaryLanguage` / `x-detected-language` header), falling back to `recognizeMultilingualInput(writtenText).primaryLanguage` if no query language was recorded.
3. **Script vs. Language:** Romanized Marathi (`aaj majha velapatrak kay aahe`) resolves to `mr-IN` (`latin`); Minglish (`aaj ratri valo khelaychi aahe`) resolves to `minglish` (`latin`), never Hindi or English.
