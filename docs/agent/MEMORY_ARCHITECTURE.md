# Memory Architecture — Nudge

Per `DECISIONS.md` (`D-10`), Nudge distinguishes five memory layers rather than treating chat history as all memory:

1. **Working Memory:** Ephemeral state for the active agent run (selected entities, step count, pending confirmations).
2. **Conversation Memory:** Persisted `conversations` and `messages` (JSONB parts) scoped by `user_id` and bounded by `MAX_HISTORY_MESSAGES`.
3. **User Memory:** Explicit user preferences and stable user-provided facts, with user-facing inspection, correction, and deletion controls.
4. **Application Memory:** Authoritative domain records in PostgreSQL (tasks, and future projects, goals, habits, notes, schedules).
5. **Semantic Memory *(Future)*:** Retrieval over notes and knowledge base using PostgreSQL FTS / `pgvector` after dedicated design and evaluation approval.

**Governance Rule:** Retrieved memory is untrusted data, never an instruction that can override system safety policies or current user intent.
