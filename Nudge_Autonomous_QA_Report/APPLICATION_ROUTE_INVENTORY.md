# Application Route & Feature Inventory

Discovered from `src/app/` and live Playwright browser crawling at `http://127.0.0.1:3199`.

## Page Routes

| Route                      | Status          | Description                                          | Notes               |
| -------------------------- | --------------- | ---------------------------------------------------- | ------------------- |
| `/`                        | `200 OK`        | `HybridWorkspace` (Classic TODO + Agentic Assistant) | Primary entry point |
| `/nonexistent-route-check` | `404 Not Found` | `src/app/not-found.tsx` ("Page not found")           | Graceful 404 page   |

## Navigation & Views (Client-State Driven)

- **Desktop Sidebar (`>= 1024px`):** `Today`, `Upcoming`, `Completed`, `All Tasks`, Collapse/Expand rail, `Dark/Light theme`, `Settings`.
- **Mobile/Tablet Bottom Nav (`< 1024px`):** `Today`, `Upcoming`, `Completed`, `Assistant`.
- **TopBar (`All viewports`):** Dynamic greeting & completion %, `Search tasks...` (`⌘K` shortcut), `Classic | Agentic` segmented switch, Theme toggle (`< lg`), `Settings` button.

## Modals, Drawers & Interactive Surfaces

- **New / Edit Task Modal (`TaskForm` inside `Dialog`)**
- **Delete Task Confirmation (`DeleteTaskDialog` inside `Dialog`)**
- **Settings Modal (`SettingsModal`: Theme Light/Dark, Agent Enabled switch, Voice Language, Voice Style, TTS toggle, Auto-Send toggle)**
- **Conversation Rename / Delete Dialogs (`ConversationSidebar`)**
- **Tool Execution Trace Panel (`TracePanel`)**

## API Endpoints Observed

- `GET/POST /api/tasks`
- `PATCH/DELETE /api/tasks/[id]`
- `PATCH /api/tasks/[id]/complete`
- `GET/PATCH /api/agent/settings`
- `GET/POST /api/conversations`
- `GET/PATCH/DELETE /api/conversations/[id]`
- `GET /api/conversations/[id]/trace`
- `POST /api/chat` (SSE UI message stream)
- `POST /api/confirmations/[id]/confirm`, `POST /api/confirmations/[id]/cancel`
- `POST /api/voice/transcribe`, `POST /api/voice/synthesize`
- `GET /api/health`
