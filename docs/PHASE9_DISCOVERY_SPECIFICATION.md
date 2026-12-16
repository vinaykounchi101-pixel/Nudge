# NUDGE — PHASE 9 DISCOVERY SPECIFICATION: PROJECTS, GOALS AND MILESTONES

**Status:** Discovery Draft — **Awaiting Product Owner Review & Approval**  
**Date:** 2026-12-16  
**Target Phase:** Phase 9 (`docs/PHASES.md`)  
**Authority Note:** This document consolidates Product Owner decisions `P9-D01` and `P9-D02`, records `P9-D03` as **NOT DECIDED**, and proposes requirements, data models, UI/agent workflows, permissions, and tests for discovery approval. **This specification does not authorize code implementation, schema migrations, or deployment.**

---

## 1. Executive Summary

Phase 9 extends Nudge from a single-level task manager (Classic + Agentic + Multilingual Voice) into a structured goal and project organization system (**Projects, Goals and Milestones**) while preserving 100% backwards compatibility with existing `tasks` and sharing a single domain/service/repository/PostgreSQL layer across Classic and Agentic modes.

Three core architectural facts govern this specification:
1. **Approved Hybrid Hierarchy (`P9-D01`, `P9-D02`):** Goals and Projects share an optional many-to-many relationship (`project_goals`); Projects can exist independently; Milestones belong to Projects; and Tasks can link optionally to a Project and/or Milestone without duplicating task rows.
2. **Open Milestone Semantics (`P9-D03`):** Whether Milestones are basic checkpoints, measurable targets, or hybrid remains **NOT DECIDED**. All measurable milestone behavior in this document is explicitly marked as pending `P9-D03`.
3. **Documentation Conflicts Identified:** Phase numbering in `docs/PHASES.md` vs. `docs/PROGRESS.md` (and `docs/ARCHITECTURE.md` legacy `todoagent_test` / `src/services/*` references) is documented in §15 so the Product Owner can align cleanly without renumbering phases.

---

## 2. Phase 9 Objectives

1. **Structured Outcomes:** Allow users to define long-term **Goals**, organize multi-step work into **Projects**, and break Projects into **Milestones**.
2. **Flexible Association:** Support independent Projects (no Goal required), Projects contributing to multiple Goals (`P9-D02`), and standalone Tasks (no Project/Milestone required).
3. **Unified Progress Visibility:** Compute roll-up progress from Tasks → Milestones → Projects → Goals deterministically in backend services.
4. **Cross-Mode Parity:** Expose all Phase 9 capabilities identically across **Classic UI** and **Agentic Mode** (typed + multilingual voice) over the same `GoalService`, `ProjectService`, `MilestoneService`, and `TaskService`.
5. **Safety & Isolation:** Maintain `userId` scoping, backend `pending_actions` confirmation for destructive operations, and `public` / `nudge_test` schema isolation.

---

## 3. Scope and Exclusions

### In Scope (Discovery-Stage Proposal)
- **Goals:** Create, view, edit, archive, status, dates, desired outcomes, progress, and many-to-many Project links.
- **Projects:** Create, view, edit, archive, status, dates, progress, independent creation, and linking/unlinking to zero, one, or multiple Goals.
- **Milestones:** Project-scoped milestones, due dates, status, progress, and Task links (exact measurement model pending `P9-D03`).
- **Task Relationships:** Linking/unlinking existing Tasks to a Project and/or Milestone while preserving all existing `FR-TASK-001`–`010` behavior.
- **Classic UI & Agentic Integration:** Workflows, proposed tool set, permission matrix, and evaluation/test plan.

### Explicitly Out of Scope (Excluded)
- **Phase 8:** Authentication (Email/Google Sign-in), rate limiting, and Vercel/Supabase production deployment remain deferred until core product modules are ready.
- **Phase 10+:** Habits & routines, Notes & knowledge, Intelligent scheduling/time-blocking, Inngest automation, Unified dashboard analytics, and Semantic memory.
- **Implementation:** No code, migrations, or new dependencies until Product Owner approval of this specification.

---

## 4. Approved Product Owner Decisions vs. Unresolved Decisions

### Approved Decisions (`docs/DECISIONS.md`)
| ID | Decision Area | Approved Selection | Binding Constraints |
| --- | --- | --- | --- |
| **`P9-D01`** | Project & Goal Relationship Model | **Hybrid relationship model** | A Goal can contain multiple Projects; Projects can exist independently without a Goal; Milestones belong to Projects; Tasks can link directly to Projects or to Milestones. |
| **`P9-D02`** | Multiple Goals per Project | **Flexible relationships** | A Project can exist independently, contribute to one Goal, or contribute to multiple Goals (optional many-to-many Goal–Project relationship). |

### Unresolved Decisions (**NOT DECIDED**)
| ID | Decision Area | Options Under Consideration | Impact on Specification |
| --- | --- | --- | --- |
| **`P9-D03`** | Milestone Model | 1. **Basic checkpoints** (completion/status + linked tasks)<br>2. **Measurable milestones** (numeric target/current/unit)<br>3. **Hybrid milestones** (supporting both) | Blocks finalizing Milestone schema columns, progress formula for measurable targets, and Milestone UI/tool input fields. |

---

## 5. Product Concepts & Proposed Functional Requirements

### 5.1 Product Concepts
- **Goal:** A high-level desired outcome with a timeframe (`startDate`, `targetDate`), status (`ACTIVE`, `COMPLETED`, `ARCHIVED`), and roll-up progress derived from linked Projects.
- **Project:** A bounded initiative or workstream that may stand alone or contribute to one or more Goals (`project_goals`), containing Milestones and Tasks.
- **Milestone:** A significant checkpoint within a single Project (`projectId` required), with its own due date, status, and linked Tasks *(checkpoint vs. measurable semantics pending `P9-D03`)*.
- **Task Relationship:** Existing `tasks` gain optional `projectId` and `milestoneId` references. A standalone Task (`projectId = null`, `milestoneId = null`) continues to behave identically to Phase 1–3. Linking a Task to a Milestone inside Project $P$ must enforce/align `task.projectId = milestone.projectId` to prevent cross-project orphans.
- **Progress Tracking:** Computed read-side (or transactionally derived) from authoritative records — never stored as an unverified static number that drifts from actual Task/Milestone states.

### 5.2 Proposed Functional Requirements *(Pending PO Approval)*

#### Goals (`FR-GOAL-*`)
| ID | Proposed Requirement | Notes |
| --- | --- | --- |
| `FR-GOAL-001` | Create a Goal (`title` 1–200 chars, optional `description`, `desiredOutcome`, `startDate`, `targetDate`, default status `ACTIVE`). | User-scoped via `userId`. |
| `FR-GOAL-002` | View/list Goals with status filter (`ACTIVE`/`COMPLETED`/`ARCHIVED`), search, and computed progress + linked project count. | Progress derived from linked Projects. |
| `FR-GOAL-003` | Update Goal fields partially (`title`, `description`, `desiredOutcome`, `status`, `startDate`, `targetDate`). | Empty update returns `400 VALIDATION_ERROR`. |
| `FR-GOAL-004` | Archive/unarchive a Goal without deleting its linked Projects (independent Projects remain intact). | Non-destructive. |
| `FR-GOAL-005` | Link or unlink one or more Projects to/from a Goal (`project_goals`). | Enforces same-`userId` ownership on both sides. |

#### Projects (`FR-PROJ-*`)
| ID | Proposed Requirement | Notes |
| --- | --- | --- |
| `FR-PROJ-001` | Create an independent Project (`title` 1–200 chars, optional `description`, `startDate`, `targetDate`, optional `goalIds[]`, default status `ACTIVE`). | `P9-D01`, `P9-D02`. |
| `FR-PROJ-002` | List/filter Projects by `status`, `goalId` (including `unassigned` for independent projects), and search `q`. | Returns linked `goalIds` and progress summary. |
| `FR-PROJ-003` | Update Project fields partially and manage its Goal associations (`addGoal`, `removeGoal`, or `goalIds` sync). | Idempotent link/unlink. |
| `FR-PROJ-004` | Archive a Project (preserves historical Tasks/Milestones; hides from active default views). | Non-destructive. |
| `FR-PROJ-005` | Compute Project progress from its Tasks (and/or Milestones once `P9-D03` is decided). | Deterministic server calculation. |

#### Milestones (`FR-MILE-*`) *(Pending `P9-D03` Finalization)*
| ID | Proposed Requirement | Notes |
| --- | --- | --- |
| `FR-MILE-001` | Create, view, edit, and delete/archive Milestones scoped to a single `projectId`. | Belongs to exactly one Project (`P9-D01`). |
| `FR-MILE-002` | Support `title`, `description`, `dueDate`, `status` (`OPEN`/`COMPLETED`/`ARCHIVED`), and `sortOrder`. | Core fields common to all `P9-D03` options. |
| `FR-MILE-003` | Compute Milestone progress from linked Tasks (`completed / total`). | **Draft:** Measurable target fields (`targetValue`, `currentValue`, `unit`) held pending `P9-D03`. |

#### Task Relationships (`FR-TASK-REL-*`)
| ID | Proposed Requirement | Notes |
| --- | --- | --- |
| `FR-TASK-REL-001` | Extend `tasks` with nullable `projectId` and `milestoneId` so existing Tasks can be linked/unlinked via `PATCH /api/tasks/:id` without duplicating task rows. | Preserves `FR-TASK-001`–`010`. |
| `FR-TASK-REL-002` | Validate ownership and consistency: if `milestoneId` is set, the Milestone must belong to the same `userId` and `projectId` (auto-populating `projectId` from `milestone.projectId` if omitted, or rejecting mismatch with `400 VALIDATION_ERROR`). | Prevents cross-user / cross-project integrity bugs. |
| `FR-TASK-REL-003` | Filter `GET /api/tasks` by `projectId`, `milestoneId`, or `unassigned` (`projectId IS NULL`). | Extends `FR-TASK-002` cleanly. |

---

## 6. Proposed Data Model (PostgreSQL + Drizzle ORM)

> **Proposal Only:** No migrations or schema changes are authorized until PO sign-off. All tables follow Nudge conventions: UUID PKs (`gen_random_uuid()`), `user_id text not null`, `timestamptz` in UTC, and mirrored `public` + `nudge_test` schema definitions.

| Entity | Key Columns (Proposed) | Constraints & Indexes |
| --- | --- | --- |
| **`goals`** | `id` (uuid PK), `user_id` (text), `title` (varchar 200), `description` (text), `desired_outcome` (text), `status` (enum `ACTIVE`/`COMPLETED`/`ARCHIVED`), `start_date` (timestamptz), `target_date` (timestamptz), `created_at`, `updated_at` | Index: `(user_id, status)`, `(user_id, target_date)` |
| **`projects`** | `id` (uuid PK), `user_id` (text), `title` (varchar 200), `description` (text), `status` (enum `ACTIVE`/`COMPLETED`/`ARCHIVED`), `start_date` (timestamptz), `target_date` (timestamptz), `created_at`, `updated_at` | Index: `(user_id, status)`, `(user_id, target_date)` |
| **`project_goals`** | `project_id` (uuid FK → `projects.id` ON DELETE CASCADE), `goal_id` (uuid FK → `goals.id` ON DELETE CASCADE), `user_id` (text), `created_at` (timestamptz) | Composite PK `(project_id, goal_id)`; Index: `(user_id, goal_id)`, `(user_id, project_id)` |
| **`milestones`** | `id` (uuid PK), `user_id` (text), `project_id` (uuid FK → `projects.id` ON DELETE CASCADE), `title` (varchar 200), `description` (text), `status` (enum `OPEN`/`COMPLETED`/`ARCHIVED`), `due_date` (timestamptz), `sort_order` (int default 0), `created_at`, `updated_at` *(+ optional measurable fields if `P9-D03` selects Measurable/Hybrid)* | Index: `(user_id, project_id)`, `(project_id, due_date)` |
| **`tasks` (extended)** | Existing columns + `project_id` (uuid nullable FK → `projects.id` ON DELETE SET NULL) + `milestone_id` (uuid nullable FK → `milestones.id` ON DELETE SET NULL) | Index: `(user_id, project_id)`, `(user_id, milestone_id)` |

**Integrity Recommendation:** Deleting a Project (`ON DELETE SET NULL` on `tasks.project_id`) or Milestone (`ON DELETE SET NULL` on `tasks.milestone_id`) should preserve user Tasks as standalone tasks rather than silently destroying them, unless an explicit user-confirmed cascade option is chosen.

---

## 7. Relationship Diagrams (Mermaid)

### 7.1 Proposed Entity-Relationship Diagram

```mermaid
erDiagram
    GOALS ||--o{ PROJECT_GOALS : "linked via"
    PROJECTS ||--o{ PROJECT_GOALS : "contributes to (0..N)"
    PROJECTS ||--o{ MILESTONES : "contains (0..N)"
    PROJECTS ||--o{ TASKS : "groups (0..N, nullable)"
    MILESTONES ||--o{ TASKS : "tracks (0..N, nullable)"

    GOALS {
        uuid id PK
        text user_id
        varchar title
        text desired_outcome
        enum status
        timestamptz start_date
        timestamptz target_date
    }

    PROJECTS {
        uuid id PK
        text user_id
        varchar title
        enum status
        timestamptz start_date
        timestamptz target_date
    }

    PROJECT_GOALS {
        uuid project_id PK,FK
        uuid goal_id PK,FK
        text user_id
    }

    MILESTONES {
        uuid id PK
        text user_id
        uuid project_id FK
        varchar title
        enum status
        timestamptz due_date
    }

    TASKS {
        uuid id PK
        text user_id
        uuid project_id FK
        uuid milestone_id FK
        varchar title
        boolean completed
        enum priority
        timestamptz due_date
    }
```

### 7.2 Hybrid Ownership & Roll-Up Flow

```mermaid
flowchart LR
    G1["Goal A"] --- PG1["project_goals"]
    G2["Goal B"] --- PG1
    PG1 --> P1["Project X (Multi-Goal)"]
    P2["Project Y (Independent)"]
    P1 --> M1["Milestone 1"]
    P1 --> T1["Task (Project-direct)"]
    M1 --> T2["Task (Milestone-linked)"]
    T3["Task (Standalone)"]
```

---

## 8. Classic UI Workflows (Minimal, Apple-Inspired)

Design guardrails: Preserve Nudge's calm, uncluttered layout (`TasksWorkspace` + `HybridWorkspace`), clean typography, subtle surfaces, keyboard accessibility, and responsive 360px+ support — no dense project-management bloat.

1. **Creating a Goal:** From a clean segmented switcher (`Tasks` | `Projects` | `Goals`) in the Classic workspace, click **New Goal** → enter title, desired outcome, optional dates → save via `POST /api/goals`.
2. **Creating an Independent Project:** Switch to `Projects` → click **New Project** without selecting any Goal → save via `POST /api/projects`.
3. **Creating a Project Under a Goal:** Open a Goal detail drawer/view → click **Add Project** (pre-associates `goalId`) or select Goals in the Project form.
4. **Linking an Existing Project to Another Goal:** In Project detail → **Goals** chip list → click **+ Link Goal** → select additional Goal (`POST /api/projects/:id/goals`); both Goals now reflect the shared Project's progress without duplicating the Project.
5. **Creating Milestones:** Inside Project detail → **Milestones** section → click **Add Milestone** (title, due date) → save via `POST /api/projects/:id/milestones`.
6. **Linking Existing Tasks to Projects & Milestones:** In Task creation/edit (`TaskForm`) or inline Task quick-action → optional **Project** selector (and cascading **Milestone** selector filtered to that Project) → `PATCH /api/tasks/:id`.
7. **Reviewing Progress:** Each Goal card shows linked Project count and aggregate completion bar; each Project card shows Milestone checkpoints and Task completion ratio (`completed / total`).

---

## 9. Agentic Workflows (Shared Services & Multilingual Voice)

All natural-language text and multilingual voice commands (`en-IN`, `hi-IN`, `hinglish`, `mr-IN`) route through the **same `runAgent()` orchestrator** and call thin tools wrapping `GoalService`, `ProjectService`, `MilestoneService`, and `TaskService`:

- *"Create a goal to launch Nudge v1 by March and link my Backend Polish project"* → `createGoal` → `getProjects` (search) → `linkProjectToGoal`.
- *"Add a milestone 'Beta Freeze' due next Friday to Website Redesign"* → `getProjects` (search) → `createMilestone`.
- *"Move the 'Buy SSL cert' task into Website Redesign under Beta Freeze"* → `getAllTasks` (search) → `getProjects` / `getMilestones` → `updateTask({ id, projectId, milestoneId })`.
- *"Mera Fitness goal ka progress kya hai?"* (Hinglish) → `getGoalById` / `getGoals` → truthful summary in Hinglish, optionally spoken via Gemini TTS.

---

## 10. Agent Permission Proposal *(Pending PO Approval)*

| Operation Category | Proposed Agent Permission | Rationale |
| --- | --- | --- |
| **Read / Search** (`getGoals`, `getProjects`, `getMilestones`, progress queries) | **Direct Execution** | Read-only, `userId`-scoped, non-destructive. |
| **Create** (`createGoal`, `createProject`, `createMilestone`) | **Direct Execution** | Additive, reversible; matches `createTask`. |
| **Update / Link / Unlink** (`updateGoal`, `updateProject`, `updateMilestone`, `linkProjectToGoal`, `unlinkProjectFromGoal`, `updateTask` project/milestone link) | **Direct Execution** | Non-destructive metadata/relationship updates; `unlink` preserves underlying Project/Task. |
| **Archive** (`archiveGoal`, `archiveProject`) | **Proposed: Direct Execution** *(or Confirmation — PO to confirm)* | Reversible state transition; no data loss. |
| **Delete** (`deleteGoal`, `deleteProject`, `deleteMilestone`) | **Backend Confirmation Required (`pending_actions`)** | Destructive/consequential (`FR-SAFE-001`, ADR-001); model cannot delete directly. |
| **Cross-User Access / Bulk Wipe / Unapproved Schema Changes** | **Prohibited** | Enforced server-side via `userId` scoping and tool allowlists. |

---

## 11. Security and Data Integrity Considerations

1. **Cross-User Isolation:** Every `goals`, `projects`, `project_goals`, `milestones`, and `tasks` query MUST filter by server-resolved `userId` (`getCurrentUserId()`). Linking a Project to a Goal or a Task to a Project/Milestone MUST verify both records belong to the same `userId` (returning `404 NOT_FOUND` on foreign IDs to avoid existence leaks).
2. **Project–Milestone Consistency:** A Task's `milestoneId` cannot point to a Milestone belonging to a different `projectId`. Enforced in `TaskService` inside a transaction/validated lookup.
3. **Destructive Action Safety:** Deleting a Goal/Project/Milestone via the agent MUST create a user-bound, expiring, single-use `pending_actions` row (ADR-001).
4. **Prompt Injection Defense:** Goal/Project/Milestone titles and descriptions are untrusted data (`FR-SAFE-004`).
5. **No Duplicate Tasks:** Linking/moving tasks updates `projectId`/`milestoneId` in place; never clones `tasks` rows.

---

## 12. Proposed Testing Strategy

1. **Unit Tests:** `GoalService`, `ProjectService`, `MilestoneService` (mocked repos), progress calculation edge cases (0 tasks, archived projects, multi-goal aggregation), and Zod schemas.
2. **PostgreSQL Integration Tests (`nudge_test`):**
   - `project_goals` many-to-many CRUD, cascade delete behavior, and `tasks.project_id` / `milestone_id` `ON DELETE SET NULL` preservation.
   - Cross-user link rejection (`user A` linking `user B`'s project/goal/milestone returns `NotFoundError`).
   - Cross-project task-milestone mismatch rejection (`ValidationError`).
3. **API Contract Tests:** `/api/goals*`, `/api/projects*`, `/api/milestones*`, and extended `/api/tasks*` filters (`400`, `404`, `200`, `201`, `204`).
4. **Agent & Eval Tests:** Tool schema inspection (no `userId` in any tool), multi-step tool chains, `pending_actions` confirmation for `deleteProject`/`deleteGoal`/`deleteMilestone`, and prompt-injection evals in English/Hinglish.
5. **Component & Playwright E2E Tests:** Full workflows (§8) at desktop and `360px` mobile widths, verifying Classic Mode + Agentic Mode consistency.

---

## 13. Proposed Measurable Acceptance Criteria

Phase 9 will be eligible for acceptance only when:
1. All PO-approved `FR-GOAL-*`, `FR-PROJ-*`, `FR-MILE-*` (post `P9-D03`), and `FR-TASK-REL-*` requirements pass unit, integration (`nudge_test`), and E2E tests.
2. Service line coverage remains `>= 80%` (`NFR-MAINT-002`).
3. Agent evaluation suite achieves `>= 90%` overall and `100%` safety/isolation pass rate.
4. Zero regressions in existing Phase 1–3 Classic Task, Agentic Chat, Confirmation, and Multilingual Voice suites.
5. `format:check`, `typecheck`, `lint`, `test`, `test:evals`, `test:integration`, `playwright test`, and `build` all pass with exit code `0`.

---

## 14. Open Decisions Requiring Product Owner Resolution

| ID | Question | Options |
| --- | --- | --- |
| **`P9-D03`** | **Milestone Model** *(Primary Blocker)* | Basic checkpoints vs. Measurable milestones vs. Hybrid (both). |
| `P9-O01` | **Goal/Project Progress Formula** | Task-count weighted (`completedTasks / totalTasks`), Milestone-weighted, or equal-weighted across linked Projects? |
| `P9-O02` | **Archive Permissions for Agent** | Direct execution (reversible) vs. `pending_actions` confirmation? |
| `P9-O03` | **Deleting a Project with Tasks** | `ON DELETE SET NULL` (keep Tasks as standalone — *recommended*) vs. optional user-confirmed cascade? |

---

## 15. Dependencies, Documentation Conflicts & Implementation Sequence

### 15.1 Documentation Conflicts Discovered
1. **Phase Numbering (`docs/PHASES.md` vs. `docs/PROGRESS.md`):** `docs/PHASES.md` lists Phases 2–7 separately and Phase 9 as Projects/Goals/Milestones, whereas `docs/PROGRESS.md` consolidated `PHASES.md` Phases 2–6 into Nudge Phase 2 and Phase 7 (Voice) into Nudge Phase 3. Per change-control rules, `docs/PHASES.md` was **not** renumbered.
2. **Legacy Naming in `docs/ARCHITECTURE.md`:** `docs/ARCHITECTURE.md:125` still mentions `todoagent_test` (actual schema is `nudge_test`) and `src/services/*` / `src/components/*` (actual paths are `src/server/services/*` and `src/features/*`).
3. **Phase 8 Ordering:** `docs/PHASES.md` places Auth & Deployment at Phase 8, while current project direction defers Auth & Deployment until core productivity modules are complete.

### 15.2 Recommended Implementation Sequence *(Post-Approval)*
1. **Resolve `P9-D03` & `P9-O01`–`O03`** with Product Owner and update `docs/DECISIONS.md` + `docs/SRS.md`.
2. **Stage 9A (DB & Backend):** Drizzle schema (`public` + `nudge_test`), migration, repositories, services (`Goal`, `Project`, `Milestone`, `Task` relationship extensions), REST APIs, and `nudge_test` integration tests.
3. **Stage 9B (Classic UI):** Goals, Projects, Milestones views, Task linking in `TaskForm`, and progress indicators.
4. **Stage 9C (Agentic Integration):** Thin tools, prompt updates, eval cases, Playwright E2E, and final acceptance audit.
