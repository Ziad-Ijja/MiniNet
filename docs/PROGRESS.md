# MiniNet progress and handover

Last updated: 2026-11-28 (Europe/Paris).

## Current state

- Phase: Stage 1 architecture consolidation complete; Stage 2 scaffold is next.
  No application code exists yet.
- Active checkout: primary repository, `D:/Codebase/MiniNet`, branch `main`.
- Workflow exception: the user requested remaining on `main` for now, without
  creating or switching to another worktree. Normal Gitflow rules remain in
  [AGENTS.md](../AGENTS.md) for when this exception ends.
- Agreed stack: Next.js App Router, React, strict TypeScript, PostgreSQL, Prisma,
  opaque server-side sessions, Vitest, Playwright, and Docker Compose.
- Architecture baseline: [corrected architecture](architecture/README.md).
- Stage 1 deliverables: [ACME model](architecture/mininet.acme),
  [traceability matrix](architecture/traceability.md), and
  [validation record](architecture/validation.md). The MiniNet skill is aligned.
- Original assignment and course PDFs: [reference index](references/README.md),
  versioned in `docs/references/` for consultation when requirements are unclear.
- Delivery sequence and acceptance gates: [implementation plan](IMPLEMENTATION_PLAN.md).
- Publication of this documentation baseline is authorized by the user. Git history
  and the remote branch record the resulting commit and publication state.

## Stage status

| Stage | Status | Completed evidence | Remaining work |
|---|---|---|---|
| 1 - Architecture | Complete | Corrected architecture/diagrams; standalone ACME; dedicated planned traceability; aligned MiniNet skill; source/BNF review and passing structural checks | No Stage 1 gate work remains; actual ACME parser validation and Mermaid visual rendering remain explicit limitations |
| 2 - Scaffold | Pending | None | Next.js scaffold, development tooling, runtime/version configuration, README, local DB service |
| 3 - Contracts | Pending | Design-level contracts only | Implement domain types, interfaces, composition root, boundary checks |
| 4 - Storage | Pending | Design only | Prisma schema, migrations, repositories, transactions, isolated integration tests, seed |
| 5 - Authentication | Pending | Design only | Registration/login/logout, sessions, protected page, behavior tests |
| 6 - Reproduction | Pending | Startup target documented | Docker build/Compose, migration/seed initialization, clean-volume verification |
| 7 - Friends | Pending | Design only | Search, mutual friendship operations, FriendLookup, UI and tests |
| 8 - Posts/feed | Pending | Design only | Three post kinds, friend-only feed, pagination, UI and tests |
| 9 - Messaging | Pending | Design only | Private conversations, membership enforcement, UI and tests |
| 10 - Submission | Pending | Deliverable expectations documented | Full checks, clean installation, final report, demo script and traceability audit |

## Next concrete actions

1. Review the completed Stage 1 documentation and its explicit validation limits.
2. When implementation is requested, begin Stage 2: scaffold minimal Next.js with
   strict TypeScript, pinned compatible versions, pnpm, tooling, developer database
   service, and setup README. Do not implement later business features prematurely.
3. Preserve the current `main` checkout exception until the user changes it.
4. Replace planned code/test references with actual evidence as subsequent stages
   are implemented; run a compatible ACME parser if tooling later becomes available.

## Limitations and open verification

- ACME source was reviewed against the published CMU Acme/Armani BNF and passed
  structural cross-document checks, but was not validated by an ACME parser.
  No configured parser or command named acme/acmecheck/AcmeStudio was found.
  Mermaid diagram sources were structurally checked, not visually rendered.
- No package manifest, runnable app, database migrations, containers, or automated
  application tests exist. Application/build/Docker checks have not been run.
- An earlier worktree exists at `worktrees/feature-architecture-documentation` on
  `feature/architecture-documentation`. Its architecture document was copied into
  the primary checkout; the branch has not been merged and should not be treated
  as the current working location.
- Existing `develop` and feature branches predate the current main-checkout
  exception. No additional branch/worktree is needed for current documentation.

## Dated handover history

### 2026-11-28 - Architecture and planning baseline

- Reviewed the assignment, course material, project report, and implementation
  brief. Kept the six-component modular monolith and corrected inconsistent
  ApplicationAPI mapping, FriendLookup direction, return arrows, storage contracts,
  and missing logout/search operations.
- Added repository rules in `AGENTS.md`; documented the agreed stack, architecture,
  verification expectations, and Gitflow/worktree policy.
- Created `docs/architecture/README.md` and a ten-stage plan. The architecture
  contains eleven connector instances and twenty-two attachments.
- Verification performed: structural assertions checked the two diagram sources,
  connector counts and key corrected return directions; the plan's ten stages and
  ten completion gates were checked, along with document links and copy equality.
- Remaining: Stage 1 deliverables listed above; all application implementation.

### 2026-11-28 - Shared tracking and documentation organization

- Moved the plan from the repository root to `docs/IMPLEMENTATION_PLAN.md` and
  corrected its relative links. Marked Stage 1 in progress rather than complete.
- Added this shared record and mandatory read/update/handover rules in `AGENTS.md`.
- Updated `.gitignore` for worktrees, dependencies, build/test output, local
  environment files, and local tooling; preserved `.env.example`, agent instructions,
  and shared tracking documents for version control.
- Active branch/worktree: `main`, primary checkout, under the user's exception.
- Verification: documentation links, stage/status synchronization, whitespace, and
  Git tracking/ignore behavior are checked as part of this change. No application
  tests apply because this change contains only documentation and ignore rules.
- Remaining: finish Stage 1; do not claim an executable prototype exists.

### 2026-11-28 - Publish documentation baseline

- User authorized committing and pushing the staged documentation on `main`.
- Scope: `.gitignore`, `AGENTS.md`, corrected architecture, implementation plan,
  and this shared progress record; application implementation remains unstarted.
- Verification before publication: `git diff --cached --check`, staged-file review,
  remote/upstream inspection, and fetch/divergence check. Application tests do not
  apply to this documentation-only baseline.
- Next concrete action: complete the remaining Stage 1 architecture deliverables.
  Report the actual commit/push outcome in the session handover; Git history is the
  source of truth for the resulting revision.

### 2026-11-28 - Version original course and assignment PDFs

- Active branch/worktree: `main`, primary checkout, as explicitly requested.
- Added unchanged `ASA-2.pdf` and `Projet ASA 2026- MiniNet.pdf` under
  `docs/references/`, with a reference index and links from the architecture.
- Updated `AGENTS.md` to require consultation of original pages when uncertain,
  distinguish requirements from examples/team decisions, inspect scanned pages
  where extraction is incomplete, and record consequential interpretations.
- Verification: compare SHA-256 hashes with the originals; verify PDF signatures,
  documentation links, Git ignore/tracking behavior, and whitespace. No application
  tests apply; this change does not alter the architecture or implement features.
- Remaining: Stage 1 ACME/traceability/skill alignment; all application stages.

### 2026-11-28 - Stage 1 architecture consolidation completed

- Agent / branch / worktree: stage_1_architecture subagent; `main`; primary checkout,
  following the user's explicit exception. No commit or push made in this stage.
- Created `docs/architecture/mininet.acme`: eight modeled elements (six core plus
  two boundaries), nineteen ports, eleven connector instances in four annotated
  families, twenty-two roles, and twenty-two attachments. Preserved report topology;
  added logout/search and domain repository annotations with optional support noted.
- Created `docs/architecture/traceability.md`: EF-01 through EF-05 map to owners,
  provided/required ports, connector paths, planned code, and planned tests.
- Created `docs/architecture/validation.md`; updated the architecture README to
  link actual deliverables and remove obsolete future-extraction language.
- Aligned `MiniNet-SKILL.md`: ApplicationAPI handlers/facade ownership, FriendLookup
  direction, logout, optional profile/post operations, browser/server entry paths,
  Storage adapter ownership, early app/database Docker reproduction, and the same
  ten-stage sequence with UI included in each feature slice.
- Source interpretation: assignment PDF pages 1-2 requires C&C/ADL description,
  traceability, conformance, and five functions; it does not require advanced
  extensions or the examples' component names. Report PDF pages 6-8, sections
  3.3-3.4, supplies the topology and original ACME. These originals were visually
  inspected as well as text-extracted, and remain unchanged.
- Syntax review: CMU Acme/Armani BNF (`ArmaniParser.html`), especially declarations,
  properties, and attachments; replaced compact comma-separated roles with explicit
  Role declarations. No actual parser was run; limitation recorded as Stage 1 allows.
- Verification run: Python standard-library structural check (`python -` from the
  primary checkout) passed component/port/connector/role counts, endpoint resolution,
  required/provided direction, one attachment per role, complete port coverage,
  exact README/skill/ACME attachment equality, service-operation equality, topology
  labels, corrected sequence returns, all five planned requirement/evidence rows,
  local links, and balanced Markdown fences. `git diff --check` passed.
- Not run: ACME parser, Mermaid visual rendering, application/build/database/Docker
  tests. No application implementation exists, so runtime evidence remains planned.
- Stage 1 gate met: representations agree and each requirement has ownership,
  interfaces/dependencies, and planned evidence. Synchronized this record and the
  implementation plan. Next concrete action: Stage 2 scaffold when requested.

## Handover entry template

Append an entry for each subsequent working session or meaningful handoff:

```text
### YYYY-MM-DD - Short description
- Agent / branch / worktree:
- Stage and status:
- Completed (paths and behavior):
- Verification (exact checks, results, checks not run):
- Remaining / blockers:
- Next concrete action:
```
