# Browser Crawling Report — Nudge

**Date:** 2026-12-17  
**Target URL:** `http://127.0.0.1:3100` (`NUDGE_DB_TARGET=nudge_test`)  
**Browser:** Visible Google Chrome (`channel: "chrome"`, `headless: false`, `1440×900` desktop + `390×844` mobile)

## Crawled Sections & Results

| Section / Route | Status | Observed Behavior |
| --- | --- | --- |
| Home / Initial Load (`/`) | **PASS** | Page loaded cleanly (`title: "Nudge"`), Classic Workspace rendered with Sidebar, TopBar, DateStrip, TaskProgressCard, QuickAddTask, and TaskList. |
| Sidebar → `Upcoming` | **PASS** | Switched to Upcoming view without broken or empty states. |
| Sidebar → `Completed` | **PASS** | Switched to Completed view without broken or empty states. |
| Sidebar → `All Tasks` | **PASS** | Switched to All Tasks view without broken or empty states. |
| Sidebar → `Today` | **PASS** | Returned to Today view cleanly. |
| Settings Modal & Theme Switch | **PASS** | Opened `Settings` dialog, toggled `Dark` (`data-theme="dark"`) and `Light` (`data-theme="light"`), verified `Toggle AI Agent` switch (`aria-checked="true"`), closed modal. |
| Agentic Mode (`TopBar` switch) | **PASS** | Switched to `Agentic` mode; `ChatPanel`, `ConversationSidebar`, and `VoiceControls` rendered cleanly. |
| Voice Controls & Preferences | **PASS** | Opened `Voice preferences` (`SlidersHorizontal` button), verified `Voice language`, `Voice style`, `Speak replies`, `Mute`, and `Auto-send voice transcript` controls. |
| Mobile Layout (`390×844`) | **PASS** | `horizontalOverflow=false`, `MobileNav` visible at bottom. |
