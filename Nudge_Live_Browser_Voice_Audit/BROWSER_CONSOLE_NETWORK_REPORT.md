# Browser Console & Network Report — Nudge

**Date:** 2026-12-17  
**Browser:** Google Chrome (headed, `1440×900` & `390×844`)

## Console & Page Errors

- **Uncaught `pageerror` exceptions:** `0`
- **React / Hydration errors:** `0`
- **Console warnings:** `0`
- **Console errors observed:**
  1. `Failed to load resource: the server responded with a status of 404 (Not Found)` (missing `/favicon.ico`)
  2. `Failed to load resource: the server responded with a status of 400 (Bad Request)` (from `/api/tasks` query below)

## Network Observations

1. **Task query `400 Bad Request` during Today view load:**
   - Request: `GET http://127.0.0.1:3100/api/tasks?status=pending&sortBy=dueDate&sortOrder=asc&dueAfter=2026-12-16T18%3A30%3A00.000Z`
   - Status: `400 Bad Request`
2. **Voice Synthesis API (`POST /api/voice/synthesize`):**
   - Run 1 (`task-55`): `6/6` calls returned `200 OK` (no client/server crash, real Gemini synthesis reached).
   - Run 2–4 (`task-64`, `task-71`, `task-85`): `429 Too Many Requests` (`"AI provider rate limit reached. Please wait a moment and try again."`) handled cleanly by `GeminiVoiceAdapter` / `handleRoute` without stack traces or secret exposure.
3. **Security Check:** No API keys, tokens, or sensitive headers were exposed in browser console or network responses.
