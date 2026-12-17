# Application Interaction Report — Nudge

**Date:** 2026-12-17  
**Database Target:** `nudge_test` (isolated non-production schema)

## Interactive Flows Exercised

1. **Quick Add Task (`QuickAddTask`):**
   - Entered `"Audit Voice Task 1797504519012"` and pressed `Enter`.
   - Verified the created task appeared immediately in the task list.
2. **Search & Filtering (`TopBar` / `TaskFilters`):**
   - Typed the created task title into the search input; verified debounced filtering matched and displayed the task (`visible=true`).
   - Cleared the search input; full list restored.
3. **Delete Task Confirmation Dialog (`DeleteTaskDialog`):**
   - Clicked the task's Delete button, waited for the confirmation modal, confirmed deletion, and verified the task was removed.
4. **Theme Switching (`SettingsModal` + `ThemeProvider`):**
   - Toggled `Dark` and `Light` buttons; verified `document.documentElement.getAttribute("data-theme")` updated to `"dark"` and `"light"`.
5. **Agentic Mode & Voice Controls (`HybridWorkspace`, `VoiceControls`):**
   - Switched from `Classic` to `Agentic` via `TopBar`.
   - Expanded `Voice preferences`, changed `Voice language` (`en-IN`, `hi-IN`, `mr-IN`) and `Voice style` (`indian-neutral`, `warm`, `clear`, `concise`), toggled `Mute / Unmute` (`aria-pressed="true"` -> `"false"`), and toggled `Read replies aloud` (`true` -> `false` -> `true`).
