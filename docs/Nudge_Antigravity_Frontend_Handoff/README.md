# Nudge — Antigravity Frontend Design Handoff

This package is the approved visual and implementation handoff for the Nudge frontend.

## Start here
1. Read `ANTIGRAVITY_BUILD_INSTRUCTIONS.md` completely.
2. Read `docs/FRONTEND_DESIGN_SPEC.md`.
3. Review both approved dashboard references in `assets/`.
4. Read `docs/BACKEND_INTEGRATION_CONTRACT.md` before connecting UI actions.
5. Use `styles/design-tokens.css` as the source of truth for theme tokens.

## Approved direction
- Premium, calm, Apple-inspired productivity UI.
- Light theme is the default; dark theme is a first-class matching theme.
- Spacious layout, generous padding, clear hierarchy and soft pastel-blue accents.
- Avoid generic AI gradients, neon effects, excessive glassmorphism and crowded layouts.
- Preserve native/original icon and emoji colors. Do not recolor all icons to blue.
- Keep Classic and Agentic modes as two surfaces over the same backend business services.
- Responsive desktop, tablet and mobile behavior.

## Package contents
- `ANTIGRAVITY_BUILD_INSTRUCTIONS.md` — copy/paste execution brief for Antigravity.
- `docs/FRONTEND_DESIGN_SPEC.md` — visual system, layouts, interactions and responsive rules.
- `docs/BACKEND_INTEGRATION_CONTRACT.md` — verified backend routes and integration constraints.
- `docs/COMPONENT_MAP.md` — suggested reusable component architecture.
- `docs/ACCEPTANCE_CHECKLIST.md` — visual, functional, accessibility and regression checks.
- `styles/design-tokens.css` — light/dark CSS custom properties.
- `assets/` — light dashboard reference, dark dashboard reference and overview boards.

## Important scope boundary
This is a design and build handoff, not authorization to expand product scope. Implement only screens and actions supported by the current Nudge backend and approved requirements. Projects, Goals, Habits, Notes, Calendar scheduling and other discovery-gated modules must remain non-functional placeholders or be omitted until their data models, APIs and Product Owner approval exist.

Do not inspect, print, modify or expose `.env`, `.env.local`, `.env.example`, credentials or secret-containing files. Do not invent endpoints. Do not change backend behavior to make a visual component easier.
