# Antigravity Build Instructions — Nudge Frontend

You are implementing the approved Nudge frontend in the existing Nudge repository.

## Mandatory first actions
1. Inspect the existing repository, current branch, `AGENTS.md`, `docs/PHASES.md`, `docs/SRS.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/TECHNICAL.md`, `docs/PROGRESS.md`, and current frontend files.
2. Read this handoff package, especially `docs/FRONTEND_DESIGN_SPEC.md` and `docs/BACKEND_INTEGRATION_CONTRACT.md`.
3. Do not assume the handoff's proposed component filenames must replace existing project structure. Map the design to the actual repository architecture.
4. Before coding, produce a short implementation plan listing screens, existing components to reuse, files to change, backend endpoints to call, and validation commands. Stop for Product Owner approval if the repository's current phase gates or `AGENTS.md` require it.

## Source of truth and precedence
- The repository's current `AGENTS.md`, approved SRS/architecture/API docs, and Product Owner decisions are authoritative.
- This handoff defines the approved visual target.
- Existing backend contracts are authoritative; the frontend must adapt to them.
- If a conflict exists, do not silently resolve it. Report the conflict and ask for a decision.

## Visual target
Match the supplied `assets/nudge-dashboard-light-reference.png` and `assets/nudge-dashboard-dark-reference.png` closely:
- Left navigation rail with Nudge mark, primary task navigation, workspace section, settings and workspace profile.
- Main content with greeting/date, search, Classic/Agentic switch, notification/profile controls, Today heading, progress summary, week/date strip, task rows and quick-add.
- Agentic assistant panel on the right on wide desktop, with conversation bubbles, tool/action cards and composer.
- Light theme is default. Dark theme preserves the same geometry, density, hierarchy and blue accent behavior.
- Spacious, understated, crisp typography; subtle borders and shadows; rounded but not excessively pill-shaped cards.
- Keep emoji and icon source colors natural. Do not globally tint icons.
- Replace vivid purple with muted lavender (`#E8E4EF` light / `#34313F` dark), used sparingly.
- No AI-themed mesh gradients, glowing orbs, noisy backgrounds or decorative 3D effects.

## Implementation constraints
- Continue the existing Next.js App Router + React + strict TypeScript + Tailwind CSS + shadcn/ui stack.
- Reuse installed dependencies. Do not add a UI library, animation package or icon package without approval.
- Keep the existing feature-oriented modular monolith structure.
- Client components in `src/features/*` and `src/components/*` communicate with `/api/*` only.
- Do not import server services, repositories, database clients or agent internals into client components.
- Use existing backend routes and response envelopes. Do not invent APIs or fake successful mutations.
- Classic and Agentic modes must remain backed by the same task records and server-side services.
- Maintain loading, empty, error, retry, disabled, confirmation and success states.
- Destructive agent actions must use the existing server-enforced confirmation flow. Never implement confirmation as a client-only prompt.
- Preserve keyboard accessibility, visible focus, dialog focus trapping/restoration and reduced-motion preferences.
- Do not change folder structure or backend schemas without explicit approval.

## Scope
Implement the existing product surfaces that are supported by the current repository:
- Classic tasks workspace: list, filter, search, create, edit, complete/reopen, delete.
- Agentic assistant: conversation list/detail, streaming chat, tool trace, confirmation cards and agent enable/disable.
- Voice controls: transcription, transcript review, synthesis playback, replay/stop/mute and language settings.
- Settings only where current APIs support them.
- Responsive navigation and desktop/mobile layouts.

Do not implement Projects, Goals, Habits, Notes, Calendar scheduling, automation, or other discovery-gated modules merely because they appear in a conceptual workspace navigation. Keep them hidden or clearly disabled until approved backend contracts exist.

## Theme requirements
- Implement theme switching using the supplied `styles/design-tokens.css` as the token source.
- Support light and dark themes without duplicating component markup.
- Default to light theme unless the existing app has a persisted user choice.
- Ensure charts/status/priority badges remain legible in both themes.
- Do not use green as a dominant accent. Green may be used sparingly for semantic success/online states only.

## Quality gates
After implementation run the repository's applicable commands, at minimum:
- `npm run format:check`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run test:integration` when isolated test DB is configured and safe
- `npm run build`
- Playwright tests only against an approved isolated E2E database target; never point E2E writes at production/public data.

Do not read or display any environment files or secret values. Validate environment configuration by checking code and variable presence only.

## Delivery report
At completion report:
1. Changed/created files.
2. Screens and interactions implemented.
3. Exact API routes used.
4. Commands run and actual results.
5. Screenshots for light and dark at desktop and mobile sizes.
6. Known limitations and unimplemented discovery-gated modules.
7. Any deviations from the approved references, with reasons.

Do not claim pixel-perfect or test success unless actually verified.
