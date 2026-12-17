# Automated Test Report

**Date:** 2026-12-17  
**Environment:** Windows, Node `v24.19.0`, `nudge_test` schema for integration tests

## Executed Quality Gates

| Command | Result | Scope |
| --- | --- | --- |
| `npm.cmd run lint` | **PASS** | ESLint + strict layer boundaries (`0` errors, `0` warnings) |
| `npm.cmd run typecheck` | **PASS** | TypeScript strict (`tsc --noEmit`) |
| `npm.cmd run test` | **PASS** | **22 files / 81 tests** (includes `multilingual-recognition.test.ts`, `speech-formatter.test.ts`, `voice-playback-controls.test.tsx`) |
| `npm.cmd run test:evals` | **PASS** | **2 files / 2 suites** (32 agent + 6 voice eval cases) |
| `npm.cmd run test:integration` | **PASS** | **6 files / 10 tests** against `nudge_test` PostgreSQL |
| `npm.cmd run build` | **PASS** | Next.js `15.5.29` production build |
