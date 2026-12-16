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
