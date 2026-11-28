# MiniNet progress and handover

Last updated: 2026-11-28 (Europe/Paris).

## Current state

- Phase: Stages 1-3 complete; Stage 4 Storage and persistence is next. The landing
  page, environment validation, typed contracts/composition, and import checks run;
  social business services and feature journeys remain planned.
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
- Stage 3 details: [contract and boundary guide](architecture/contracts.md).
- Original assignment and course PDFs: [reference index](references/README.md),
  versioned in `docs/references/` for consultation when requirements are unclear.
- Delivery sequence and acceptance gates: [implementation plan](IMPLEMENTATION_PLAN.md).
- Developer setup and actual commands: [root README](../README.md). PostgreSQL
  runs through `compose.dev.yaml`; full app/database packaging remains Stage 6.
- Stages 1 and 2 were committed/pushed as `68db299` and `467eed8` on `main`.
  Stage 3 has been reviewed and its publication authorized by the user; the
  accompanying commit contains the contracts and verification record. Git history
  and the remote branch record publication state. No Stage 4+ implementation is claimed.
- Publication of this documentation baseline is authorized by the user. Git history
  and the remote branch record the resulting commit and publication state.

## Stage status

| Stage | Status | Completed evidence | Remaining work |
|---|---|---|---|
| 1 - Architecture | Complete | Corrected architecture/diagrams; standalone ACME; dedicated planned traceability; aligned MiniNet skill; source/BNF review and passing structural checks | No Stage 1 gate work remains; actual ACME parser validation and Mermaid visual rendering remain explicit limitations |
| 2 - Scaffold | Complete | Runnable Next.js/React/Tailwind landing; strict TS; pinned dependencies/lockfile; lint/format/Vitest; server env validation; healthy local PostgreSQL; setup README; passing checks | No Stage 2 gate work remains; full application packaging is Stage 6 |
| 3 - Contracts | Complete | Framework-independent domain/service/repository contracts; safe transport helpers; typed factory composition; AST boundary checker and negative tests; all checks passed | No Stage 3 gate work remains; implementations and runtime security remain later stages |
| 4 - Storage | Pending | Design only | Prisma schema, migrations, repositories, transactions, isolated integration tests, seed |
| 5 - Authentication | Pending | Design only | Registration/login/logout, sessions, protected page, behavior tests |
| 6 - Reproduction | Pending | Startup target documented | Docker build/Compose, migration/seed initialization, clean-volume verification |
| 7 - Friends | Pending | Design only | Search, mutual friendship operations, FriendLookup, UI and tests |
| 8 - Posts/feed | Pending | Design only | Three post kinds, friend-only feed, pagination, UI and tests |
| 9 - Messaging | Pending | Design only | Private conversations, membership enforcement, UI and tests |
| 10 - Submission | Pending | Deliverable expectations documented | Full checks, clean installation, final report, demo script and traceability audit |

## Next concrete actions

1. Review Stage 3 contracts/composition/boundary changes and their documented limits.
2. Continue with Stage 4 when requested: Prisma schema, committed migrations,
   domain repositories, atomic pair/message guarantees, isolated integration tests,
   and repeatable seed. Keep social services/routes for their planned stages.
3. Preserve the current `main` checkout exception until the user changes it.
4. Replace planned code/test references with actual evidence as subsequent stages
   are implemented; run a compatible ACME parser if tooling later becomes available.

## Limitations and open verification

- ACME source was reviewed against the published CMU Acme/Armani BNF and passed
  structural cross-document checks, but was not validated by an ACME parser.
  No configured parser or command named acme/acmecheck/AcmeStudio was found.
  Mermaid diagram sources were structurally checked, not visually rendered.
- The app contains a landing page/environment configuration plus typed domain and
  component/repository contracts, transport helpers, factory wiring, and static
  dependency checks. Database migrations, Prisma repositories, concrete business
  services, authentication, social HTTP routes, and requirement/browser journeys do
  not exist yet. Vitest covers configuration and Stage 3 mechanisms; it does not
  prove runtime authorization, cursor ordering, or transaction behavior. Database
  container health/connection is verified, not domain storage.
- The import checker is an AST/module-graph policy, not a sandbox or whole-program
  proof. It rejects uninspected local code and computed imports; arbitrary package
  internals/eval/loaders and semantic route delegation require review/tests.
- The pinned Node recommendation is 22.23.5; local checks used the available
  compatible Node 22.13.0. Other operating systems have not been tested.
- Full `docker compose up --build` application reproduction is not available until
  Stage 6. Current `pnpm db:up` starts only the developer database.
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

### 2026-11-28 - Stage 1 publication and Stage 2 application foundation

- Agent / branch / worktree: primary agent; `main`; primary checkout, retaining
  the user's explicit exception. Stage 1 committed/pushed as `68db299` before
  starting Stage 2. Stage 2 has not been committed or pushed in this session.
- Completed: hand-written Next.js App Router scaffold preserving the existing
  repository; landing page/layout/local SVG icon and Tailwind styling; strict TS
  and `@/*` alias; pinned package versions, pnpm manifest, and lockfile; ESLint,
  Prettier, Vitest; server-only Zod environment validation at server initialization.
- Configuration paths: `package.json`, `pnpm-lock.yaml`, `.nvmrc`, `.npmrc`,
  `tsconfig.json`, `next.config.ts`, `instrumentation.ts`, `eslint.config.mjs`,
  `postcss.config.mjs`, `vitest.config.mts`, Prettier/ignore files, and `.env.example`.
  Config implementation is under `src/infrastructure/config/`; nine meaningful
  environment tests are in `tests/unit/env.test.ts`.
- Added `compose.dev.yaml` with PostgreSQL 17.12 Alpine pinned by digest, localhost
  port binding, named persistence volume, and readiness checks. Added developer
  commands and root README covering setup, checks, shutdown, isolated worktrees,
  destructive reset, and the distinction from Stage 6 full-stack reproduction.
- Actual installed versions: Next.js 16.4.6, React/React DOM 19.3.1, TypeScript
  5.9.3, Tailwind/PostCSS plugin 4.3.5, Zod 4.6.7, Vitest 5.1.2, ESLint 9.39.5,
  Prettier 3.10.1, pnpm 12.15.0; local runtime Node 22.13.0. `.nvmrc` recommends
  Node 22.23.5 from the Node 22 LTS release listing. TypeScript 5.9 and ESLint 9
  were selected for the installed Next.js lint plugins' declared compatibility.
- Checks passed: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`
  (Next type generation then tsc), `pnpm format:check`, `pnpm test` (9/9), and
  `pnpm build`. Development and production starts served HTTP 200; missing route
  returned HTTP 404. A separate production startup rejected an invalid DATABASE_URL
  with a sanitized error. Initial tests exposed a throwing URL refinement, fixed
  before the final pass; Next link/PostCSS lint issues were also corrected.
- Database checks passed: `pnpm db:up`, Compose config validation, healthy service
  status, and `psql` selecting current database/user/version. Docker Desktop was
  initially stopped; started it using `docker desktop start`. No existing database
  was reset or deleted.
- Browser evidence: Playwright CLI inspected the production page at 1440x1000 and
  375x812, checked no horizontal overflow, one main heading, keyboard skip-link
  focus and activation moving focus to MAIN, working About anchor, and no console errors/warnings after adding the
  local icon. Screenshots are local ignored artifacts under `output/playwright/`.
- Next.js development attempted to append managed instructions to `AGENTS.md`;
  set `agentRules: false` and verified its managed block was removed while the
  reviewed instructions stayed unchanged. Worktrees and generated output are
  excluded from TS, ESLint, Prettier, Tailwind discovery, Git, and Docker context.
- Remaining: Stage 3 contracts/composition/import boundaries; Stage 4 persistence;
  Stage 5+ social functionality. No empty business components or false feature
  implementations were added. Actual ACME parser and architecture Mermaid visual
  validation remain unperformed as previously documented.
- Local services left available for review: production preview at
  `http://127.0.0.1:3000` and the healthy developer PostgreSQL container. The
  temporary development server on port 3001 and Playwright browser were closed.
- Next concrete action: Stage 3. Keep this record and the plan synchronized.

### 2026-11-28 - Publish Stage 2

- Active branch/worktree: `main`, primary checkout, under the user's exception.
- User authorized committing and pushing the completed Stage 2 scaffold.
- Reviewed the staged scope, ran `git diff --cached --check`, fetched the remote,
  and confirmed the local/remote base had not diverged. The Stage 2 checks above
  remain the implementation evidence; no code changes were made for publication.
- Next concrete action: Stage 3 domain contracts, composition, and import boundaries.

### 2026-11-28 - Stage 3 domain contracts, composition, and boundary enforcement

- Agent / branch / worktree: stage_3_contracts subagent; `main`; primary checkout,
  retaining the user's explicit exception. No commit/push or dependency additions.
- Added framework-independent public entities/post variants/page/actor contracts
  and separate internal account/session/credential/SessionGrant records under
  `src/architecture/contracts/`. Internal raw session issuance exists only to let
  a future HTTP adapter set an HTTP-only cookie; it is not a browser response DTO.
- Added domain error codes, provided business ports and narrow required storage
  views, domain repositories, and explicit atomic canonical-pair/first-message
  contracts. These signatures do not implement or prove persistence guarantees.
- Added ApplicationAPI HttpRequests/request-context contracts, safe explicit DTO
  mappers, sanitized error mapping, and bounded pagination normalization. Runtime
  credential-bearing objects are tested to ensure mappers drop extra private fields.
  Cursor encoding/DB query semantics remain deferred; protected services still need
  actual session/domain authorization implementations in later stages.
- Added `src/infrastructure/composition/container.ts`: typed factories receive
  narrow storage slices; PostManager receives a projected FriendLookup only; the
  facade receives the four business interfaces. No default/fake successful
  business implementations, global service instances, schema, or social routes.
- Added `scripts/check-boundaries.mjs` and `pnpm check:boundaries`, using installed
  TypeScript AST/module resolution. It checks imports/re-exports/import types,
  require/import-equals/literal dynamic imports, aliases and relative paths,
  shared contract direction, private components, database ownership, and transitive
  client leaks including type-only barrels and bare/qualified Node builtins.
  Computed imports and uninspected local source dependencies are rejected. Tests
  include a root helper outside the scanned graph and positive approved-source cases.
- Actual tests: `tests/unit/application-boundary.test.ts`,
  `tests/unit/composition.test.ts`, and `tests/unit/boundaries.test.mjs`; existing
  environment tests remain. Vitest includes TS/MTS/MJS unit test sources.
- Updated README, contract guide, architecture/traceability, MiniNet skill, plan,
  and this record. ACME topology remains six core plus two boundary elements,
  nineteen ports, four connector families, eleven instances, twenty-two attachments.
- Checks passed: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`
  (58/58 across four files), `pnpm check:boundaries` (14 source files), and
  `pnpm build`. Commands ran sequentially where `.next` output is shared.
- Not run/not applicable: database transaction/migration/integration tests,
  authentication or social browser journeys, new UI validation, actual ACME parser.
  No UI, database container, or original PDF changes were made. The existing local
  preview process was not stopped; parent can refresh/restart it if needed after build.
- Remaining/next concrete action: Stage 4 implementation against the typed Storage
  contract. Stage 3's gate is met; runtime behavior remains explicitly unimplemented.
- Parent review: checked contracts, DTO whitelisting, narrow factory wiring,
  checker implementation and negative fixtures. Requested and verified coverage
  for bare Node builtins, type-only internal barrels, and uninspected local helper
  imports. Staged the reviewed Stage 3 files on `main`; no commit or push.

### 2026-11-28 - Publish Stage 3 and delegate Stage 4

- Active branch/worktree: `main`, primary checkout, under the user's exception.
- User authorized committing/pushing the reviewed Stage 3 changes and delegating
  Stage 4 to a new subagent. Reviewed staged scope/whitespace and confirmed the
  fetched remote base had not diverged before publication.
- Stage 3 verification is recorded above. Next task is Storage schema/migrations,
  repositories, atomic persistence guarantees, isolated integration tests, and seed.
- Stage 4 must preserve the architecture and avoid implementing authentication or
  other social services/routes ahead of their planned stages.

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
