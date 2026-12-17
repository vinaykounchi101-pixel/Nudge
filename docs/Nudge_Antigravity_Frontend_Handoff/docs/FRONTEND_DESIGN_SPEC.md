# Nudge Frontend Design Specification

## 1. Product experience
Nudge is a hybrid productivity application with two modes:
- **Classic**: direct, familiar task management.
- **Agentic**: natural-language assistant that can read and mutate the same task data through approved server tools.

The mode switch changes the interaction surface, not the source of truth. The task list and agent must never maintain separate task stores.

## 2. Visual principles
- Premium, minimal, calm and human; Apple-inspired rather than generic AI SaaS.
- Light theme default with a coordinated dark theme.
- Generous whitespace and card padding; avoid dense dashboards.
- Soft powder-blue surfaces and a restrained blue primary action.
- Charcoal/near-black text in light mode; warm light text in dark mode.
- Thin neutral borders, restrained shadows, consistent radii.
- Typography: Geist preferred if already installed; otherwise use the repository's existing approved sans-serif. Do not add fonts without approval.
- Preserve native emoji and original icon colors.
- Avoid green as a brand accent. Semantic green is acceptable only for success/online status.
- Replace saturated purple accents with muted lavender: light `#E8E4EF`, dark `#34313F`. Use it sparingly for secondary emphasis, never as a competing primary accent.
- Avoid gradient-heavy backgrounds, glassmorphism overload, neon, decorative AI orbs and excessive animation.

## 3. Desktop dashboard composition
At wide desktop widths:
- Fixed/collapsible left sidebar, approximately 250–270 px when expanded.
- Main task workspace uses the largest share of available width.
- Agentic mode may show a right assistant panel around 380–420 px.
- Header row: date, greeting, search, Classic/Agentic switch, notification and profile affordances.
- Today section: title and Add Task action.
- Progress card: circular progress, completed/remaining/total counts.
- Week/date selector with selected day clearly highlighted.
- Task list: checkbox, title, due time/date, priority badge, overflow menu.
- Quick-add field at the bottom of the task area.
- Assistant panel: title/status, conversation messages, structured tool/confirmation cards, composer with voice affordance.

The reference image is a visual target, not a requirement to hard-code sample data or the displayed date/user name.

## 4. Navigation and scope
Current backend-supported navigation:
- Today / all tasks
- Upcoming (derived using task due dates and existing list API)
- Completed (existing status filter)
- Inbox only if mapped to a supported existing task view; otherwise omit/disable rather than inventing inbox storage.
- Agentic assistant
- Settings for agent enablement and voice preferences, where API-backed.

Projects, Goals, Habits, Notes, Calendar, focus sessions, automation and notification inbox are discovery-gated. Do not present them as functional features until the relevant schema, service, API and Product Owner approval exist.

## 5. Task interactions
Use existing task API contract:
- List with status, priority, dueBefore, dueAfter, q, sortBy, sortOrder, limit.
- Create with title, description, dueDate, priority.
- Get one task by id.
- Patch partial task fields, including completed true/false.
- Delete task through the documented task route for Classic mode.
- Complete via the dedicated completion route if used by the current implementation.

UI states:
- Skeleton/loading state.
- Empty state with a clear create-task action.
- Error state with retry.
- Validation errors near the relevant field.
- Pending submit state that prevents duplicate submissions.
- Confirmation for destructive Classic delete.
- Toast/inline confirmation after successful mutation.
- Optimistic updates only if rollback is implemented correctly; otherwise refetch after mutation.

Priority values are `LOW`, `MEDIUM`, `HIGH`. Keep badge colors subtle and accessible.

## 6. Agentic assistant
- Streaming response display.
- Conversation history list and conversation detail.
- Tool call trace rendered as understandable, optional detail.
- Confirmation card for destructive actions. The backend owns pending-action status, expiry, single-use and authorization.
- Agent enable/disable state must be loaded and persisted via API.
- Show errors and retry actions when conversation history or detail fails to load.
- Do not fabricate a success state. Show success only after server/tool success is confirmed.
- Render model/task text as text or safely sanitized markdown; never use unsafe HTML rendering for untrusted content.

## 7. Voice
- Languages: auto, English (India), Hindi (India), Hinglish, Marathi.
- Show transcript in the composer for review; auto-send is off by default.
- TTS should speak only the final verified assistant response.
- Include replay, stop and mute controls.
- Provide typed fallback if browser speech capabilities are unavailable.
- Show clear recording/transcribing/speaking/error states.
- Never retain raw audio in frontend storage longer than necessary.

## 8. Responsive behavior
- Desktop (>= 1200 px): sidebar + task workspace + optional assistant panel.
- Tablet (768–1199 px): collapsible sidebar; assistant as a drawer or separate tab; preserve task readability.
- Mobile (<768 px): compact top bar, bottom navigation or compact drawer, single-column task list, assistant full-screen/drawer view, large touch targets.
- Do not simply shrink the desktop three-column layout.
- Keep forms and dialogs within viewport and keyboard-safe.

## 9. Motion and accessibility
- Subtle transitions only: 150–220 ms for hover/focus/panel changes.
- Respect `prefers-reduced-motion`.
- Use semantic landmarks, labels, button names, keyboard navigation and visible focus.
- Maintain WCAG AA contrast for text and controls.
- Dialogs must trap focus and restore focus to the trigger on close.
- Do not communicate priority/status using color alone.

## 10. Theme behavior
See `../styles/design-tokens.css`.
- `data-theme="light"` and `data-theme="dark"` should switch tokens.
- Components consume semantic tokens, not hard-coded colors.
- Keep geometry, spacing, typography and hierarchy identical between themes.
- Store theme preference only through an existing supported settings mechanism or a safe client preference; do not invent a backend preference endpoint.
