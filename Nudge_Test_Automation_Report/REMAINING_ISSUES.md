# Remaining Issues

1. **Sandbox Network Restriction (Environmental):**
   - `db:preflight:test`, `test:integration`, and `test:e2e` require outbound network access to Supabase PostgreSQL (`BypassSandbox: true` in this environment).
2. **Authentication Scope:**
   - Current approved scope uses `local-user` session (`getCurrentUserId()`); multi-user auth is scheduled for a later phase.
3. **Minor UI Audit Items (from `Nudge_Autonomous_QA_Report`):**
   - `DEF-03` (P3): Missing `public/favicon.ico` causes a benign `404` in browser console.
   - `DEF-04` (P3): Secondary compact controls on `< 1024px` touch viewports remain below `44×44` CSS px.
