# Documentation Update Log

## 2026-12-15 — Technology and product decision update

Updated from the original `todo-agent-docs.zip` source package after the Product Owner selected all ten technology/architecture decisions.

Files updated:
- `README.md`: VK_ToDo vision, approved stack, setup caveats and free-tier notes.
- `AGENTS.md`: approved stack, shared-service rule, voice, memory, provider and approval constraints.
- `docs/SRS.md`: product direction and superseding v1.1 decision addendum; unresolved functional discovery clearly marked.
- `docs/ARCHITECTURE.md`: provider abstraction, voice pipeline, Inngest, TanStack Query/SWR fallback, Vercel/Supabase, memory and domain architecture.
- `docs/PHASES.md`: updated selected technologies and added discovery-gated product roadmap.
- `docs/SECURITY.md`: voice privacy, provider handling, memory governance, background workflow idempotency and quota controls.
- `docs/DECISIONS.md`: new consolidated decision register.

Preservation:
- Original SRS task-agent requirements were retained as the baseline.
- Detailed requirements for projects, goals, habits, notes, scheduling, automation and dashboard are not fabricated; they remain discovery items.
- `.env.example` was copied byte-for-byte from the original archive and was not opened or inspected.
- No source code, dependency manifests, database schemas, migrations, credentials or cloud resources were changed or created.
- This is a documentation-only update and does not authorize implementation.
