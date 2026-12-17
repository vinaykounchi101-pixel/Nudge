# Accessibility Audit Report

**Scope Note:** `@axe-core/playwright` is not installed in `package.json` (no dependencies were added per audit rules). Accordingly, this audit reports **automated DOM/ARIA/contrast/keyboard checks** and **browser-assisted inspection**, and explicitly **does not claim full WCAG 2.2 AA compliance** where manual screen-reader or full axe-core rule coverage was not run.

## Automated / Browser-Assisted Checks Performed

- **Semantic Landmarks:** `main` (1), `aside` (1), `header` (2), `nav` (2) verified.
- **Heading Hierarchy:** `H1` → `H2` → `H3` verified.
- **Accessible Names:** `0` unlabeled visible buttons (`unlabeledButtons: []`) and `0` unlabeled inputs (`unlabeledInputs: []`) verified.
- **Keyboard Navigation:** `Tab` focus movement, `Escape` modal dismissal, and `⌘K` search focus verified.
- **Primary Contrast:** Light (`rgb(17, 24, 39)` on `rgb(248, 250, 255)`) and Dark (`rgb(243, 244, 246)` on `rgb(17, 18, 21)`) verified.
- **Touch Targets:** Primary actions (`TopBar`, `TaskItem` Edit/Delete, `ConversationSidebar` rows) verified at `44×44` CSS px on mobile; remaining compact secondary controls documented as `DEF-04`.

## Not Tested (Out of Tooling Scope)

- Live screen-reader announcement testing (NVDA / VoiceOver / JAWS).
- Full automated WCAG 2.2 AA rule sweep via `axe-core`.
