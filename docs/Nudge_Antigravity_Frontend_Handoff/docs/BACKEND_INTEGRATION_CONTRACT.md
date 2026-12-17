# Backend Integration Contract — Verified Nudge API Surface

This document captures the API surface documented in the current Nudge repository at handoff preparation. Before implementation, compare it with the current `docs/API.md` and route handlers because code may have advanced.

## General
- Base path: `/api`.
- Success responses are JSON payloads (with `x-request-id` where implemented).
- Error envelope: `{ "error": { "code": string, "message": string, "details"?: unknown } }`.
- User identity is resolved server-side. Never send a userId from the browser as authority.
- Do not access `.env*` files or expose credentials.

## Tasks
- `GET /api/tasks`
  - Query: `status=all|pending|completed`, `priority=LOW|MEDIUM|HIGH`, `dueBefore`, `dueAfter`, `q`, `sortBy=createdAt|dueDate|priority`, `sortOrder=asc|desc`, `limit=1..100`.
  - Response: `{ tasks: Task[] }`.
- `POST /api/tasks`
  - Body: `{ title, description?, dueDate?, priority? }`.
  - Response: `{ task: Task }` (201).
- `GET /api/tasks/:id`
  - Response: `{ task: Task }`.
- `PATCH /api/tasks/:id`
  - Body: partial task fields: `title`, `description`, `dueDate`, `priority`, `completed`.
  - Response: `{ task: Task }`.
- `DELETE /api/tasks/:id`
  - Response: 204 No Content.
- `POST /api/tasks/:id/complete`
  - Response: `{ task: Task }`.

Task shape documented:
`{ id, userId, title, description, completed, dueDate, priority, createdAt, updatedAt }`.

## Agent settings
- `GET /api/agent/settings`
  - Returns `enabled`, `voiceLanguage`, `voiceAutoSend`, `voiceTtsEnabled`, `voiceStyle`, `updatedAt`.
- `PATCH /api/agent/settings`
  - Updates supported settings. Current documented voice language values: `auto`, `en-IN`, `hi-IN`, `hinglish`, `mr-IN`.
  - Current documented voice styles: `indian-neutral`, `warm`, `clear`, `concise`.

## Chat and conversations
- `POST /api/chat`
  - Streams AI SDK UI message stream.
  - Request accepts `conversationId?`, `message?`, `messages?`.
  - Response headers include `x-conversation-id`, `x-request-id`.
  - Relevant errors include validation, forbidden (agent disabled), not found, rate limited and model unavailable.
- `GET /api/conversations` — `{ conversations: [...] }`.
- `POST /api/conversations` — create conversation.
- `GET /api/conversations/:id` — conversation and persisted messages; current implementation may also return confirmations.
- `PATCH /api/conversations/:id` — rename.
- `DELETE /api/conversations/:id` — delete conversation.
- `GET /api/conversations/:id/trace` — `{ logs: [...] }`.

## Destructive confirmations
- `POST /api/confirmations/:id/confirm`
- `POST /api/confirmations/:id/cancel`
- Backend validates ownership, pending state, expiry and single use. Client must display backend status and never execute destructive actions itself.

## Voice
- `POST /api/voice/transcribe`
  - multipart form with audio file and optional language hint, or documented JSON audio payload.
  - Max audio size documented as 10 MB.
- `POST /api/voice/synthesize`
  - JSON text plus optional language and voice style.
  - Returns audio payload/base64 metadata for playback.

## Health
- `GET /api/health`.

## Integration rules
1. Inspect actual route handlers and API docs before wiring each surface.
2. Use a typed API client and Zod schemas where already present.
3. Handle 204 responses without trying to parse JSON.
4. Handle streaming `/api/chat` using the repository's installed AI SDK and current transport patterns.
5. Do not assume undocumented endpoints, fields, sort behavior or pagination.
6. Do not bypass services, repositories, confirmation policy or server identity.
7. Projects, goals, habits, notes, calendar and notification APIs are not established by this contract; do not invent them.
