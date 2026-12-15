# Nudge — Repository Session Memory

**Last Updated:** 2026-12-16

## Environment & Tooling Notes (Windows)
- PowerShell execution policy blocks `npm.ps1` / `npx.ps1`; always invoke `npm.cmd` and `npx.cmd`.
- Node.js `v24.19.0`, npm `11.17.0` installed.
- `.env` is used locally (git-ignored); `.env.local` does not exist. Never read, print, or commit `.env*` files.
- `package.json` uses `node --env-file-if-exists=.env --env-file-if-exists=.env.local` for `db:migrate`, `db:migrate:test`, and `test:integration`.

## Standing Rules & Conventions
- Follow all 9 user mandatory rules in `AGENTS.md` (`"Roger That"` / `"Over n Out"`, `"hi"` / `"bye"` → `"Signing off"`, never touch `.env`, never hardcode).
- Backend-first development: complete approved backend scope and validation before frontend product UI.
- Phase 0 is **100% verified** (`PASS — READY FOR PRODUCT OWNER APPROVAL`). Do not start Phase 1 until explicitly approved.
- `DATABASE_URL` and `DATABASE_URL_TEST` currently point to the same Supabase endpoint; isolation is enforced via explicit `pgSchema("nudge_test")` in Drizzle rather than session `search_path`.
