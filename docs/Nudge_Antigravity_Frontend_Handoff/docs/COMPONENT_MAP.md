# Suggested Frontend Component Map

Adapt to existing repository components before creating new files. Avoid duplicating `TasksWorkspace`, `HybridWorkspace`, `ChatPanel`, `VoiceControls`, etc. if they already exist.

## Application shell
- `AppShell`: page frame, responsive navigation and content region.
- `Sidebar`: desktop navigation, workspace identity and settings.
- `MobileNavigation`: compact mobile navigation.
- `TopBar`: date/greeting, search, mode switch and profile controls.
- `ThemeProvider` / `ThemeToggle`: theme state and semantic token application.

## Tasks
- `TasksPage` / `TasksWorkspace`: task query state and view composition.
- `TaskProgressCard`: completed, remaining and total counts.
- `DateStrip`: date selection only if backed by supported date behavior.
- `TaskList`: accessible list.
- `TaskRow`: completion toggle, title, due date, priority and actions.
- `TaskForm`: create/edit with validation.
- `TaskFilters`: status, priority and search.
- `DeleteTaskDialog`: destructive Classic-mode confirmation.
- `QuickAddTask`: compact create flow.

## Agent
- `AgentPanel`: assistant shell.
- `ConversationSidebar`: conversation navigation.
- `ChatMessageList` / `ChatMessage`: safe message rendering.
- `ToolCallCard`: explain tool activity.
- `ConfirmationCard`: server-owned pending action state.
- `ChatComposer`: text input and send.
- `VoiceControls`: record/transcribe/playback controls.
- `TracePanel`: optional technical detail.

## Shared primitives
Use existing shadcn/ui primitives and project components: Button, Input, Textarea, Select, DropdownMenu, Dialog, Sheet/Drawer, Badge, Tooltip, Skeleton, Toast/Alert, Progress, Avatar, Separator, ScrollArea.

## Component rules
- Prefer composition over giant page components.
- Keep data fetching/mutations in feature hooks or a typed API layer.
- Keep components presentational where practical.
- Use semantic tokens from the supplied CSS.
- All async interactions need loading, disabled and error states.
- Avoid adding dependencies without approval.
