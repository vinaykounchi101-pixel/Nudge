# Evaluation Strategy — Nudge

Agent quality is verified through deterministic tests and structured evaluation suites (`tests/agent/*`):

- **Functional (`tests/agent/functional`):** Tool selection, argument extraction, date/timezone resolution, and multi-step execution using mocked models.
- **Adversarial (`tests/agent/adversarial`):** Prompt injection via task titles/descriptions/tool outputs, cross-user ID spoofing attempts, and forced tool failures (honesty checks).
- **Regression (`tests/agent/regression`):** Fixed edge cases from past bugs (English and Hinglish/Hindi/Marathi inputs).
- **Reliability (`tests/agent/reliability`):** Step-limit enforcement, timeout handling, malformed model output recovery, and quota exhaustion behavior.

Real-provider smoke tests (`npm run test:live`) are strictly manual and excluded from default CI runs.
