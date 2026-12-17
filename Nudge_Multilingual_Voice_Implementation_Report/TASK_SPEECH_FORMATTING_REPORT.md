# Task Speech Formatting Report

**Modules:** `src/lib/multilingual/speech-formatter.ts` + `src/server/services/voice.service.ts`

## Written vs. Spoken Separation

- **Written Response:** Remains detailed and structured in `ChatPanel` (markdown, bullet lists, task status, dates/times).
- **Spoken Response (`VoiceService.synthesize()`):**
  - Strips UUIDs, `(ID: ...)`, `[pending]`/`[completed]`/`[low|medium|high]` tags, `status:`/`priority:` labels, markdown syntax (`**`, `` ` ``, `#`, `>`), and fenced code/JSON blocks.
  - Preserves proper nouns (`valo` → `Valorant`, `YouTube`, `Google`, `iPhone`).
  - Deduplicates repeated adjacent time expressions.
  - Never modifies the original written message shown to the user.
