# VK_ToDo Decision Register

**Status:** Product Owner decisions recorded from the technology-selection discussion.  
**Scope:** Approved technology and high-level architecture decisions. Detailed feature discovery remains open.  
**Rule:** Do not reinterpret an approved decision without explicit Product Owner approval.

## 1. Approved decisions

| ID | Decision area | Selected option | Recorded decision | Notes / constraints |
|---|---|---|---|---|
| D-01 | AI model provider | Option D | Multi-provider architecture; Gemini is the initial provider | Provider-neutral adapter; do not hardcode Gemini into domain services |
| D-02 | Speech recognition | Option C | Hybrid Web Speech API + Gemini transcription path | Graceful fallback and transcript review; browser support varies |
| D-03 | Voice generation | Option C | Gemini TTS primary + browser SpeechSynthesis fallback | TTS is separate from agent tool-calling; fallback depends on installed device voices |
| D-04 | Agent architecture | Option C | Central orchestrator with specialized capability modules | Begin as a modular single-agent system, not multiple autonomous agents |
| D-05 | Authentication | Recommended option accepted | No auth in initial single-user development; Email + Google Sign-in planned for later production | Auth is not part of initial implementation phase |
| D-06 | Database | Option A | PostgreSQL | Drizzle ORM remains selected in the original SRS |
| D-07 | Client data fetching | Recommendation accepted with flexibility | TanStack Query primary; SWR is approved fallback | Do not install both by default; keep data access replaceable |
| D-08 | Background processing | Recommendation accepted, free-tier constraint | Inngest, free tier first | Recheck quotas; no paid upgrade or unapproved paid usage |
| D-09 | Hosting | Option D | Vercel + Supabase | Vercel hosts app; Supabase hosts PostgreSQL; keep environments isolated |
| D-10 | Memory | Option C | Advanced layered memory architecture | Working, conversation, user, application and later semantic retrieval |
| P9-D01 | Phase 9: Project & Goal relationship model | Hybrid relationship model | Goal can contain multiple Projects; Projects can exist independently without a Goal; Milestones belong to Projects; Tasks can link directly to Projects or to Milestones | See `docs/PHASE9_DISCOVERY_SPECIFICATION.md`; does not authorize implementation until Phase 9 sign-off |
| P9-D02 | Phase 9: Multiple Goals per Project | Flexible relationships | A Project can exist independently, contribute to one Goal, or contribute to multiple Goals (optional many-to-many Goal–Project relationship) | Implemented via join entity (`project_goals`); no duplicate Project records |

## 2. Supporting stack

| Layer | Selected technology |
|---|---|
| Language | TypeScript (strict) |
| Application framework | Next.js App Router |
| UI | React |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Motion | GSAP, Lenis, Framer Motion |
| AI SDK | Vercel AI SDK |
| Initial AI provider | Gemini |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Validation | Zod |
| Data fetching | TanStack Query (SWR fallback) |
| Background workflows | Inngest |
| Hosting | Vercel + Supabase |
| Unit/integration testing | Vitest |
| End-to-end testing | Playwright |
| Agent quality | Custom evals, adversarial tests, regression suites, failure injection and reliability benchmarks |

## 3. Voice behavior decisions

- Supported languages: English, Hindi, Hinglish and Marathi.
- Detect the spoken language where possible and respond in the same language.
- Allow user-controlled language and voice preferences.
- Select a suitable Indian regional voice style where available.
- Do not promise exact personal accent cloning.
- Display response text while audio plays.
- Provide replay, stop and mute controls.
- Keep typed chat available as a fallback.
- Do not store raw voice recordings by default.
- Gemini TTS receives the final verified response text; the agent's tool-call result is not itself assumed to be audio.

## 4. Background workflow free-tier policy

The Inngest Free plan was checked during the decision update. The official pricing page listed 50,000 executions/month and 500,000 events/month, plus other plan limits. Execution counting includes a function run and its steps. Limits and pricing can change; verify before implementation and deployment.

- Official pricing: https://www.inngest.com/pricing
- No automatic paid upgrade.
- Track usage and design for quota exhaustion.
- Persist or safely defer scheduled work rather than silently dropping it.
- Use local development tooling during development where possible.

## 5. Product direction already approved

VK_ToDo is an all-in-one productivity application, not just a task manager. The approved direction includes:
- Tasks.
- Projects, goals and milestones.
- Habits and routines.
- Intelligent planning and scheduling.
- Notes and knowledge management.
- Agentic assistant.
- Automation and proactive assistance.
- Unified productivity dashboard and insights.
- Traditional Mode and Agentic Mode over the same data and services.

Detailed module requirements and acceptance criteria are still open and must be discovered with the Product Owner.

## 6. Open decisions requiring a future discussion

| ID | Area | What remains undecided |
|---|---|---|
| O-01 | Local database environment | Local PostgreSQL or dedicated non-production Supabase project |
| O-02 | Tasks | Full task lifecycle, recurrence, dependencies, subtasks, custom fields |
| O-03 | Projects/goals | Hierarchy, milestones, progress and relationships |
| O-04 | Habits/routines | Frequency, schedules, streak rules, missed-day behavior |
| O-05 | Scheduling | Calendar/time-block model, working hours, conflicts, rescheduling approval |
| O-06 | Notes | Editor, attachments, linking, search and retrieval |
| O-07 | Automation | Triggers, conditions, actions, approvals, retries and auditability |
| O-08 | Dashboard | Information hierarchy, widgets and analytics |
| O-09 | Agent permissions | Direct execution vs confirmation vs prohibited operations |
| O-10 | Memory governance | Consent, retention, correction, deletion and semantic retrieval |
| O-11 | Notifications | Browser, email, push and delivery preferences |
| O-12 | Offline support | Offline scope and synchronization/conflict behavior |
| O-13 | Agent evaluation gates | Required accuracy, safety and reliability thresholds |
| O-14 | Provider model IDs | Exact Gemini models for reasoning, transcription and TTS after current availability/quota verification |
| P9-D03 | Phase 9: Milestone model | **NOT DECIDED** — choose between Basic checkpoints, Measurable milestones, or Hybrid milestones supporting both |

## 7. Change-control rules

1. A decision is approved only when explicitly selected by the Product Owner.
2. Recommendations are not decisions until accepted.
3. Do not silently replace an approved technology.
4. Before changing a decision, explain the reason, impact, alternatives and migration cost.
5. Update this register, SRS and architecture documents together when a decision changes.
6. Document updates do not authorize code changes or cloud provisioning.
