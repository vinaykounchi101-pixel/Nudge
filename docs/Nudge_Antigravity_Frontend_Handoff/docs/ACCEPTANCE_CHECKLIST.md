# Acceptance Checklist

## Visual fidelity
- [ ] Light dashboard composition matches `assets/nudge-dashboard-light-reference.png`.
- [ ] Dark dashboard composition matches `assets/nudge-dashboard-dark-reference.png`.
- [ ] Both themes share the same spacing, hierarchy and layout geometry.
- [ ] Light theme is default unless user preference already exists.
- [ ] Pastel blue is the primary accent; no green-heavy brand palette.
- [ ] Original emoji/icon colors are preserved.
- [ ] Layout is spacious and not crowded.
- [ ] Typography and card radii are consistent.
- [ ] No generic AI gradients/orbs/glassmorphism overload.

## Functional behavior
- [ ] Classic and Agentic modes share the same task records.
- [ ] Task list/search/filter/create/edit/complete/reopen/delete work against real APIs.
- [ ] 204 delete response is handled correctly.
- [ ] Agent enablement is loaded and saved through settings API.
- [ ] Chat streams and persists conversations.
- [ ] Conversation load failures have retry behavior.
- [ ] Tool trace is accurate and optional.
- [ ] Destructive agent actions require backend confirmation.
- [ ] Confirmation expiry/cancel/confirmed states survive reload.
- [ ] Voice transcript can be reviewed before sending.
- [ ] TTS uses only verified final assistant response text.
- [ ] API failures never display fabricated success.

## Responsive and accessibility
- [ ] Desktop layout at 1440px and 1280px.
- [ ] Tablet layout at 1024px and 768px.
- [ ] Mobile layout at 390px and 360px.
- [ ] No horizontal overflow.
- [ ] Keyboard-only navigation works.
- [ ] Focus is visible.
- [ ] Dialog focus trap and restoration work.
- [ ] Screen-reader labels exist for icon-only controls.
- [ ] Reduced motion is respected.
- [ ] Contrast meets WCAG AA for text and controls.

## Engineering quality
- [ ] No client imports from server-only modules.
- [ ] No direct DB/repository/service access from client components.
- [ ] No invented API endpoints.
- [ ] No secrets or environment files inspected or exposed.
- [ ] No unauthorized folder restructure or backend schema change.
- [ ] `npm run format:check` passes.
- [ ] `npm run lint` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run test` passes.
- [ ] Integration tests run only against approved isolated test DB.
- [ ] Production build passes.
- [ ] E2E writes target only approved isolated E2E database.
