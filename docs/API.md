# Nudge — REST API Reference

**Base Path:** `/api`  
**Response Envelope:**
- Success: JSON payload (with `x-request-id` header)
- Error: `{ "error": { "code": string, "message": string, "details"?: unknown } }`

---

## Health

### `GET /api/health`
Returns application and database health status.

**Response `200 OK`:**
```json
{
  "status": "ok",
  "app": "Nudge",
  "database": {
    "configured": true,
    "connected": true
  }
}
```

---

## Tasks (`FR-TASK-001` – `FR-TASK-010`)

All task endpoints scope queries by the server-resolved `userId` (`getCurrentUserId()`).

### `GET /api/tasks`
Lists tasks for the current user.

**Query Parameters (all optional):**
- `status`: `"all"` (default) | `"pending"` | `"completed"`
- `priority`: `"LOW"` | `"MEDIUM"` | `"HIGH"`
- `dueBefore`: ISO 8601 date/datetime string
- `dueAfter`: ISO 8601 date/datetime string
- `q`: Search string (case-insensitive substring match on `title` or `description`, max 200 chars)
- `sortBy`: `"createdAt"` (default) | `"dueDate"` | `"priority"`
- `sortOrder`: `"desc"` (default) | `"asc"`
- `limit`: integer `1..100`

**Response `200 OK`:**
```json
{
  "tasks": [
    {
      "id": "uuid",
      "userId": "local-user",
      "title": "Buy milk",
      "description": null,
      "completed": false,
      "dueDate": "2026-12-20T10:00:00.000Z",
      "priority": "MEDIUM",
      "createdAt": "2026-12-16T00:00:00.000Z",
      "updatedAt": "2026-12-16T00:00:00.000Z"
    }
  ]
}
```

### `POST /api/tasks`
Creates a new task.

**Request Body:**
- `title` (required, string, 1–200 chars, trimmed)
- `description` (optional, string max 2000 chars or `null`)
- `dueDate` (optional, ISO 8601 date/datetime string or `null`)
- `priority` (optional, `"LOW"` | `"MEDIUM"` | `"HIGH"`, default `"MEDIUM"`)

**Response `201 Created`:** `{ "task": { ... } }`  
**Errors:** `400 VALIDATION_ERROR`

### `GET /api/tasks/:id`
Retrieves a single task by UUID.

**Response `200 OK`:** `{ "task": { ... } }`  
**Errors:** `400 VALIDATION_ERROR` (invalid UUID), `404 NOT_FOUND`

### `PATCH /api/tasks/:id`
Partially updates a task. At least one field must be provided.

**Request Body (at least one field required):**
- `title` (string, 1–200 chars)
- `description` (string max 2000 chars or `null`)
- `dueDate` (ISO 8601 date/datetime string or `null` to clear)
- `priority` (`"LOW"` | `"MEDIUM"` | `"HIGH"`)
- `completed` (boolean; set `false` to reopen a completed task)

**Response `200 OK`:** `{ "task": { ... } }`  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

### `DELETE /api/tasks/:id`
Deletes a task.

**Response `204 No Content`**  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

### `POST /api/tasks/:id/complete`
Marks a task completed idempotently.

**Response `200 OK`:** `{ "task": { ... } }`  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

---

## Agent Settings & Control (Phase 2)

### `GET /api/agent/settings`
Returns the persisted agent enable/disable status for the current user.

**Response `200 OK`:**
```json
{
  "enabled": true,
  "voiceLanguage": "auto",
  "voiceAutoSend": false,
  "voiceTtsEnabled": false,
  "voiceStyle": "indian-neutral",
  "updatedAt": "2026-12-16T10:00:00.000Z"
}
```

### `PATCH /api/agent/settings`
Updates agent enablement and/or multilingual voice preferences server-side (at least one field required).

**Request Body:** `{ "enabled"?: boolean, "voiceLanguage"?: "auto" | "en-IN" | "hi-IN" | "hinglish" | "mr-IN", "voiceAutoSend"?: boolean, "voiceTtsEnabled"?: boolean, "voiceStyle"?: "indian-neutral" | "warm" | "clear" | "concise" }`  
**Response `200 OK`:** Updated settings object  
**Errors:** `400 VALIDATION_ERROR`

---

## Agent Chat, Conversations & Trace (Phase 2)

### `POST /api/chat`
Streams an AI agent response (AI SDK UI message stream) using the configured provider/model and approved task tools.

**Enforcement:** Rejects with `403 FORBIDDEN` when the agent is disabled for the user.  
**Request Body:** `{ "conversationId"?: string, "message"?: string, "messages"?: UIMessage[] }`  
**Response Headers:** `x-conversation-id`, `x-request-id`  
**Errors:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (agent disabled), `404 NOT_FOUND` (conversation), `429 RATE_LIMITED`, `503 MODEL_UNAVAILABLE`

### `GET /api/conversations`
Lists conversations for the current user ordered by newest activity first.

**Response `200 OK`:** `{ "conversations": [...] }`

### `POST /api/conversations`
Creates a new conversation.

**Request Body:** `{ "title"?: string }`  
**Response `201 Created`:** `{ "conversation": { ... } }`

### `GET /api/conversations/:id`
Loads a conversation and its persisted messages (user-scoped).

**Response `200 OK`:** `{ "conversation": { ... }, "messages": [...] }`  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

### `PATCH /api/conversations/:id`
Renames a conversation.

**Request Body:** `{ "title": string }`  
**Response `200 OK`:** `{ "conversation": { ... } }`  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

### `DELETE /api/conversations/:id`
Deletes a conversation and cascades to its messages.

**Response `204 No Content`**  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

### `GET /api/conversations/:id/trace`
Returns ordered `tool_call_logs` entries for a user-owned conversation.

**Response `200 OK`:** `{ "logs": [...] }`  
**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

---

## Destructive Action Confirmations (Phase 2)

### `POST /api/confirmations/:id/confirm`
Executes a pending user-bound, non-expired, single-use destructive action (e.g., `DELETE_TASK`).

**Enforcement:** Rejects with `403 FORBIDDEN` when the agent is disabled.  
**Response `200 OK`:** `{ "confirmation": { ... }, "deletedTaskId": "uuid", "title": "..." }`  
**Errors:** `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (expired or already resolved)

### `POST /api/confirmations/:id/cancel`
Cancels a pending confirmation without executing the destructive action.

**Response `200 OK`:** `{ "confirmation": { ... } }`  
**Errors:** `404 NOT_FOUND`, `409 CONFLICT` (expired or already resolved)

---

## Multilingual Voice (Phase 3)

### `POST /api/voice/transcribe`
Transcribes spoken audio via the configured provider-neutral `VoiceProviderFactory` (`GeminiVoiceAdapter`) without retaining raw audio on disk or in the database.

**Enforcement:** Rejects with `403 FORBIDDEN` when the agent is disabled.  
**Request Body:** `multipart/form-data` (`audio` File + optional `languageHint`) or `application/json` (`{ "audioBase64": string, "mimeType": string, "languageHint"?: "auto" | "en-IN" | "hi-IN" | "hinglish" | "mr-IN" }`). Max size: `10 MB`.  
**Response `200 OK`:** `{ "transcript": string, "detectedLanguage": string, "confidence": "high" | "medium" | "low", "provider": string }`  
**Errors:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `429 RATE_LIMITED`, `503 MODEL_UNAVAILABLE`

### `POST /api/voice/synthesize`
Synthesizes speech from final verified assistant response text via the configured provider-neutral `VoiceProviderFactory` (`GeminiVoiceAdapter`), returning WAV/audio base64 for client playback (with client-side `SpeechSynthesis` fallback only when a suitable device voice exists).

**Enforcement:** Rejects with `403 FORBIDDEN` when the agent is disabled.  
**Request Body:** `{ "text": string (1–4000 chars), "language"?: "auto" | "en-IN" | "hi-IN" | "hinglish" | "mr-IN", "voiceStyle"?: "indian-neutral" | "warm" | "clear" | "concise" }`  
**Response `200 OK`:** `{ "audioBase64": string, "mimeType": string, "voiceName": string, "language": string, "provider": string }`  
**Errors:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `429 RATE_LIMITED`, `503 MODEL_UNAVAILABLE`
