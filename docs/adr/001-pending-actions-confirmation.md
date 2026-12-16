# ADR-001: Server-Side `pending_actions` Confirmation vs. SDK Tool-Approval

**Status:** Accepted  
**Date:** 2026-12-16  
**Context:** `docs/SRS.md` (D-2, `FR-SAFE-001`, `FR-SAFE-002`), `docs/PHASES.md` (Phase 6), `docs/SECURITY.md` (T1, T11)

## Decision

Nudge uses a dedicated server-side `pending_actions` PostgreSQL table and explicit `/api/confirmations/:id/{confirm,cancel}` endpoints (`ConfirmationService` + `ConfirmationRepository`) for destructive actions (`deleteTask`), rather than relying on an AI-SDK-specific tool-approval protocol.

## Rationale

1. **Provider and SDK Independence (`D-01`):** `pending_actions` keeps confirmation state in PostgreSQL behind `ConfirmationService`, so switching AI providers or upgrading the AI SDK never alters destructive-action safety guarantees.
2. **Backend Enforcement (`FR-SAFE-001`):** The model has no tool that deletes directly. `deleteTask` only inserts a `PENDING` row; actual deletion happens exclusively when the authenticated/resolved user clicks **Confirm** in the UI and hits `POST /api/confirmations/:id/confirm`.
3. **Expiry, Single-Use, and Ownership (`FR-SAFE-002`):** `ConfirmationService` enforces `userId` ownership, `PENDING_ACTION_TTL_MINUTES` expiration (default 10 minutes), and atomic single-use transitions (`PENDING` → `CONFIRMED` / `CANCELLED` / `EXPIRED`), preventing replay and cross-user attacks.
4. **Auditability & Persistence:** Pending confirmations survive page reloads and server restarts, and are directly testable in Vitest unit, `nudge_test` PostgreSQL integration, live Gemini smoke, and Playwright E2E suites.

## Consequences

- Every future destructive tool (e.g., bulk delete) must follow the same `pending_actions` pattern.
- No AI SDK experimental approval hooks are required or coupled into domain services.
