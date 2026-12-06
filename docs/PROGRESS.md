# MiniNet progress and handover

Last updated: 2026-12-06 (Europe/Paris).

## Current state

- Phase: Stages 1-10 complete. Authentication, mutual friends/search, publications
  and friend-only pagination run against Storage, including production Docker
  startup and persistent demo data. Stage 7 is pushed as `b5af5c8`; Stage 8 is
  reviewed and pushed as `40f4c30`. Stage 9 private messaging passed parent review
  and is pushed as `3352352`. Stage 10 final audit/report/demo passed parent review;
  publication is authorized and recorded in Git history/the remote branch.
- Active checkout: primary repository, `C:/dev/VisualStudioCode/coding/MiniNet`, branch `main`.
- Workflow exception: the user requested remaining on `main` for now, without
  creating or switching to another worktree. Normal Gitflow rules remain in
  [AGENTS.md](../AGENTS.md) for when this exception ends.
- Current scope decision: the user says the objective is architecture design and
  a minimal prototype, not a maintained production application. Automated test
  suites and test/lint/format tooling have been removed; architecture-to-code
  traceability, runtime configuration, and the static boundary checker remain.
  Historical verification entries predate this decision.
- Runtime stack: Next.js App Router, React, strict TypeScript, PostgreSQL, Prisma,
  opaque server-side sessions, and Docker Compose. Automated test tooling was
  removed under the current scope decision.
- Architecture baseline: [corrected architecture](architecture/README.md).
- Stage 1 deliverables: [ACME model](architecture/mininet.acme),
  [traceability matrix](architecture/traceability.md), and
  [validation record](architecture/validation.md). The MiniNet skill is aligned.
- Stage 3 details: [contract and boundary guide](architecture/contracts.md).
- Stage 4 details: [Storage/migration/test guide](architecture/storage.md).
- Stage 5 details: [authentication guide](architecture/authentication.md).
- Stage 6 details: [deployment guide](architecture/deployment.md).
- Stage 7 details: [friend management guide](architecture/friends.md).
- Stage 8 details: [posts and feed guide](architecture/posts-feed.md).
- Stage 9 details: [private messaging guide](architecture/messages.md).
- Stage 10 deliverables: [final audit](architecture/final-audit.md),
  [nine-page French report and sources](report/README.md), [demo guide](demo.md).
- Original assignment and course PDFs: [reference index](references/README.md),
  versioned in `docs/references/` for consultation when requirements are unclear.
- Delivery sequence and acceptance gates: [implementation plan](IMPLEMENTATION_PLAN.md).
- Teacher and developer commands: [root README](../README.md). Default
  `compose.yaml` packages the production app/database/initialization; the separate
  `compose.dev.yaml` starts the developer database.
- Stages 1 and 2 were committed/pushed as `68db299` and `467eed8` on `main`.
  Stage 3 has been reviewed and its publication authorized by the user; the
  contracts were pushed as `4732567`. The user has authorized publication of the
  reviewed Stage 4 implementation, pushed as `2bcc1ec`. The user has authorized
  publication of reviewed Stage 5, pushed as `043be41`.
- Publication of this documentation baseline is authorized by the user. Git history
  and the remote branch record the resulting commit and publication state.

## Stage status

| Stage | Status | Completed evidence | Remaining work |
|---|---|---|---|
| 1 - Architecture | Complete | Corrected architecture/diagrams; standalone ACME; traceability; aligned MiniNet skill; source/BNF review and structural checks; Mermaid rendered/inspected in Stage 10 | No Stage 1 gate work remains; actual ACME parser validation remains an explicit limitation |
| 2 - Scaffold | Complete | Runnable Next.js/React/Tailwind landing; strict TS; pinned dependencies/lockfile; lint/format/Vitest; server env validation; healthy local PostgreSQL; setup README; passing checks | No Stage 2 gate work remains; full application packaging is Stage 6 |
| 3 - Contracts | Complete | Framework-independent domain/service/repository contracts; safe transport helpers; typed factory composition; AST boundary checker and negative tests; all checks passed | No Stage 3 gate work remains; implementations and runtime security remain later stages |
| 4 - Storage | Complete | Six-model Prisma schema/migration; typed repositories; canonical/participant constraints; atomic concurrent writes; scoped keyset cursors; repeatable seed; 74 unit and 11 isolated integration tests; actual restart proof | No Stage 4 gate work remains; business authentication/authorization remains Stage 5+ |
| 5 - Authentication | Complete | Real UserManager/facade/routes; protected SSR account page; safe cookies/input/origin checks; 109 unit tests, 15 isolated DB tests, 3 Chromium journeys; production app and DB restart proof | No Stage 5 gate work remains; publication authorized |
| 6 - Reproduction | Complete | Pinned multistage images; default Compose initialization/health/volume; clean-source Docker build; 3 Chromium journeys; repeat seed and new-container persistence/session proof; parent review passed | No Stage 6 gate work remains; publication authorized |
| 7 - Friends | Complete | Real FriendManager and partial composition; safe search/friend routes; protected UI; 128 unit, 21 DB and 4 container browser tests; production build, startup/recreation/session persistence; parent review passed | No Stage 7 gate work remains; publication authorized |
| 8 - Posts/feed | Complete | Real PostManager through narrow FriendLookup; strict authenticated routes; protected composer/feed; 167 unit, 26 DB and 5 production-container browser tests; actual recreation/session persistence; pushed `40f4c30` | No Stage 8 gate work remains |
| 9 - Messaging | Complete | Real MessageService/full composition; strict routes and protected UI; 189 unit, 31 DB and six container browser tests; both participants reread new exchange after recreation; parent review passed | No Stage 9 gate work remains; publication authorized |
| 10 - Submission | Complete | Integrated all-function journey; 189 unit/31 DB/7 container browser tests; production build/restart gates; 9-page rendered report, demo, traceability/structural/security audit; parent review passed | Human rehearsal; parser and alternative-host limitations remain explicit |

## Next concrete actions

1. All ten stages passed review; preserve the published acceptance/report evidence.
2. Rehearse `docs/demo.md` with independent browser profiles before presenting;
   no additional implementation stage is planned.
3. Preserve the current `main` checkout exception until the user changes it.
4. Run a compatible ACME parser if tooling later becomes available; record any
   teacher-PC rehearsal and additional platform checks without assuming success.

## Limitations and open verification

- ACME source was reviewed against the published CMU Acme/Armani BNF and passed
  structural cross-document checks, but was not validated by an ACME parser.
  No configured parser or command named acme/acmecheck/AcmeStudio was found.
  Mermaid diagrams were subsequently rendered and visually inspected in Stage 10;
  their editable sources and PNG/SVG exports are tracked.
- The app contains a landing page/environment configuration plus typed domain and
  component/repository contracts, transport helpers, factory wiring, and static
  dependency checks, plus schema/migrations and Prisma repository implementations.
  Stage 5 adds real UserManager, authentication HTTP routes and the protected
  `/account` journey. Production HTTP/Chromium tests verify identity/session
  boundaries. Real PostgreSQL tests verify hashes, constraints, mapping, transactions,
  scoped ordering, seed idempotency, and app/database restart persistence. Stage 7
  adds real FriendManager and friend/search HTTP/browser authorization. Stage 8
  adds PostManager and real friend-only feed isolation/pagination. Stage 9 adds
  MessageService participant authorization and a persisted private exchange.
- The import checker is an AST/module-graph policy, not a sandbox or whole-program
  proof. It rejects uninspected local code and computed imports; arbitrary package
  internals/eval/loaders and semantic route delegation require review/tests.
- The pinned Docker Node runtime is 22.23.5; local checks use compatible Node
  22.13.0. Docker Desktop on Windows ran Linux amd64 containers successfully.
  ARM images and native Linux/macOS hosts have not been runtime-tested.
- Full `docker compose up --build` application reproduction now passes the Stage 6
  gate. Current `pnpm db:up` intentionally starts only the developer database.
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

### 2026-11-28 - Stage 4 Storage implementation

- Agent / branch / worktree: stage_4_storage subagent; `main`; primary checkout,
  under the user exception. No commit or push. Stage 3 is pushed as `4732567`.
- Added Prisma 7.10.1 schema/migration, PostgreSQL adapter and Storage repository
  implementation, scoped timestamp/UUID cursors, repeatable Argon2id demo seed,
  and a disposable PostgreSQL Compose integration runner. No social services,
  routes, or UI behavior were implemented.
- Primary implementation references: Prisma's versioned v7 PostgreSQL, generators,
  and transaction documentation; exact package metadata/API declarations. The
  supported v7 line is deliberately pinned; no Prisma 8 API mixing.
- Final verification: `pnpm install --frozen-lockfile`, `pnpm db:generate`,
  `pnpm exec prisma validate`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check`,
  `pnpm test` (74/74 across five files), `pnpm check:boundaries` (19 source files),
  `pnpm build`, and `pnpm test:integration` all passed. The isolated runner applied
  the migration to an empty database, checked status, ran the real seed CLI twice,
  and passed 11 integration tests including native immutable-pair/plaintext-hash
  backstops and both mixed timestamp and tied-ID cursor boundaries.
- Real restart evidence: the final isolated PostgreSQL container restart retained
  23 users, their ID fingerprint, and unchanged post/friend/conversation/message
  counts. A separate fresh-client read also passed. Verified owned-project cleanup
  succeeded; the developer database and volume were never reset/deleted.
- Initial tests caught CHECK/trigger errors reported by the Prisma pg adapter as
  P2039; mapping now reads structured SQLSTATE metadata and returns safe domain
  errors. Docker changed its ephemeral published port on restart; runner now
  resolves the new port before reading persistence evidence.
- Docker Desktop stopped unexpectedly during verification. Safe start/status and
  a hidden Desktop launch restored the API; no reset, prune, WSL shutdown, or
  unrelated process termination. Logs confirmed backend exits but not root cause.
- An unexpected external overwrite regressed this progress file while the agent
  had not edited it. Preserved the stale snapshot in ignored
  `output/diagnostics/progress-stale-20261128.md` and restored this file alone from
  HEAD before applying narrow Stage 4 changes. Earlier history is preserved;
  source of the overwrite is unknown.
- Pinned Prisma CLI/client/adapter 7.10.1, pg 8.23.1, @node-rs/argon2 2.2.2,
  tsx 4.23.15, dotenv 18.0.10, and @types/pg 8.23.1. Replaced an initial node-argon2
  dependency that fell back to Windows C++ compilation with platform-prebuilt
  Node-RS hashing for reproduction. Install-script allowlist is limited to the
  required Prisma/esbuild packages; generated client stays in ignored node_modules.
- Added `prisma/schema.prisma`, migration SQL/lock, `prisma.config.ts`, repeatable
  demo seed, `src/components/storage/{prisma-storage,cursor}.ts`, and private
  `src/infrastructure/database/prisma-client.ts`. Added runner/config/Compose files,
  `tests/integration/storage.test.ts`, cursor unit tests, and test-only server-marker
  alias. No architecture topology change or boundary-rule weakening was needed.
- Updated root README, storage guide, contracts/architecture/traceability/validation,
  MiniNet skill, and stage plan. Existing historical handovers remain intact.
- Parent stopped the old production preview to release host resources. No preview
  is intentionally left running by Stage 4; isolated test services were cleaned up.
- Parent review passed: inspected schema/native constraints, repository mapping,
  transaction upserts, scoped cursor bounds, seed behavior, and isolation/cleanup
  guards. Independently verified the boundary check, unchanged core ports/ACME,
  exact version pins, documentation links/status, and preservation of all previous
  handover history. Staged Stage 4 on `main`; no commit or push.
- Remaining: Stage 5. No Stage 4 gate work remains; runtime
  authentication and resource authorization are still explicitly unimplemented.

### 2026-11-29 - Publish Stage 4 and delegate Stage 5

- Active branch/worktree: `main`, primary checkout, under the user's exception.
- User authorized committing/pushing Stage 4 and delegating Stage 5 to a subagent.
- Reviewed the staged scope and whitespace; fetched origin and confirmed no
  local/remote divergence before publication. Stage 4's test evidence is recorded
  above; no implementation changes were needed for publication.
- Next task: registration/login/logout, real session validation, secure cookies,
  protected-page access, and associated unit/integration/browser evidence.
- Keep friendship, publishing/feed, messaging, and full-stack Docker packaging
  for their planned stages. Preserve history and update status with actual results.

### 2026-11-29 - Stage 5 authentication implementation (in progress)

- Agent / branch / worktree: stage_5_authentication subagent; `main`; primary checkout,
  under the user's exception. Stage 4 was pushed as `2bcc1ec`. No Stage 5 commit/push.
- Added UserManager registration/password/session validation/logout with injected
  security/clock helpers; narrow auth facade/composition; HTTP/cookie/origin adapters;
  login/register forms and protected account page. No social service placeholders.
- Added strict actor-ID rejection, bounded JSON parsing, exact JSON media types,
  origin enforcement, no-store responses, and Secure production cookies. Shared
  public request types are separate from internal session/account records.
- Initial checks passed 109 unit tests and 36-file boundary scan; lint/type fixes
  addressed neutral Zod validation allowance and ambient Argon2 const-enum access.
- Isolated database run passed 15 tests (11 Storage plus four real auth tests),
  migrated an empty database and ran the seed twice. Production HTTP/app restart
  and real browser checks are running; do not claim EF-01 complete yet.
- Remaining: complete full verification and keep current state/traceability/docs
  aligned with actual evidence. Existing handover history remains intact.

### 2026-11-29 - Stage 5 authentication completed

- Agent / branch / worktree: stage_5_authentication; `main`; primary checkout under
  the explicit exception. Stage 4 remains published as `2bcc1ec`; no Stage 5 commit/push.
- Implemented real UserManager account normalization/uniqueness, Argon2id verification,
  random 256-bit opaque session issuance, SHA-256-only persisted tokens, fresh
  expiry/revocation checks against an injected clock, logout and safe search support.
  Technical helpers stay in infrastructure and are injected; no Node/Next/Prisma
  imports entered business modules.
- Added narrow AuthenticationRequests/composeAuthentication and real auth runtime,
  without fake social services. Added strict auth facade and thin Next routes,
  bounded exact-JSON input, caller-ID rejection, exact-origin/Fetch Metadata guards,
  sanitized errors/public DTOs, no-store responses and finite HttpOnly/Lax cookies
  with Secure enabled in production. `/account` resolves identity through the facade.
- Added registration/login/logout UI with explicit POST fallback and submit disabled
  until hydration, fixed safe user messages, full navigation after login/logout,
  and protected account landing. Existing visual direction remains; desktop/mobile
  screenshots were inspected and no horizontal overflow was found. Added explicit
  dynamic identity wrapping and a maximum-length unbroken-name/username mobile test.
- Narrow boundary-policy change permits Zod alone in business modules, backed by a
  positive fixture; shared contracts still reject all external dependencies and
  existing negative rules remain. Six components/11 connectors/22 attachments unchanged.
- Actual successful checks: frozen pnpm install; `pnpm db:generate`; `pnpm lint`;
  `pnpm typecheck`; `pnpm format:check`; `pnpm test` (109/109); boundary check
  (36 files); `pnpm test:auth` (exit 0, 15/15 isolated DB tests, production build,
  live HTTP checks, actual app-process restart with the same cookie, 3/3 Chromium
  journeys, and PostgreSQL restart retaining 30 users and unchanged domain counts).
  `test:e2e` aliases the same isolated pipeline and was not redundantly rerun.
- Chromium accepted the real production Secure/HttpOnly/Lax cookie over loopback;
  browser storage/JSON expose no session token. Logout revocation and guest denial
  passed. No-JS SSR forms remain disabled with explicit POST action; URL credential
  leakage regression passes. Unknown/expired/revoked sessions and forged actor IDs
  are covered by unit/integration/HTTP tests.
- Initial browser assertion failed because the app alert and Next route announcer
  shared role=alert. Scoped app-alert lookup fixed that test; separately hardened
  prehydration form submission. Final full pipeline passed. Earlier unavailable
  tool-session output was not treated as passing evidence.
- Final owned test project `mininet-test-43dada37127c4583aeb452fa31506891` and its
  verified container/volume/network were removed. `docker compose ls` is empty;
  no owned Next/test server remains. No developer database reset or broad cleanup.
  Ignored output/stage5-auth-verification.log records final exit 0; screenshots are
  ignored artifacts. Original PDFs, AGENTS.md and earlier dated handovers preserved.
- Updated README, architecture/authentication/contracts/traceability/validation,
  skill and plan/progress. Next: parent review; Stage 6 on request. Full-stack Docker
  startup, social features, ACME parser validation and rendered Mermaid remain outside
  this completed gate; no claim of full prototype completion.

### 2026-11-29 - Stage 5 parent review and staging

- Active branch/worktree: `main`, primary checkout. Stage 4 is pushed as `2bcc1ec`;
  Stage 5 is reviewed and staged locally without a commit or push.
- Reviewed UserManager, narrow auth composition, HTTP origin/body/cookie handling,
  protected-page entry, public request/response contracts, and isolated test cleanup.
- Requested and reviewed exact media types, module-local service caching, fixed
  unexpected UI errors, safe prehydration POST behavior, scoped alert assertions,
  bounded owned-process shutdown, and maximum-length mobile identity wrapping.
- Independently checked the 36-file boundary scan, final successful pipeline log,
  desktop/mobile screenshots, document links/status, preserved HEAD handover history,
  exact dependency pins, and unchanged AGENTS/ACME/reference PDFs/database schema.
- Stage 5 verification remains 109 unit tests, 15 real DB tests, three Chromium
  journeys, production build/HTTP checks, and actual application/database restart
  evidence. No test services or preview were intentionally left running.
- Next concrete action: Stage 6 packaging when requested.

### 2026-11-29 - Stage 5 publication and Stage 6 authorization

- Agent / branch / worktree: parent agent, `main`, primary checkout
  `D:/Codebase/MiniNet`; the explicit workflow exception remains active.
- The user authorized pushing reviewed Stage 5 and delegating the next task.
  Stage 5 verification remains as recorded above; publication-only documentation
  changes do not require repeating the completed application checks.
- Checked the staged diff for whitespace errors, confirmed no unstaged changes,
  and confirmed local and remote `main` were aligned before committing.
- Next concrete action: delegate Stage 6 reproduction packaging to a subagent,
  including Docker production build, migration/seed initialization, fresh-volume
  startup and persistence verification. Stage 6 must record actual outcomes and
  remain uncommitted/unpushed pending parent review and publication authorization.

### 2026-11-29 - Stage 6 packaging started

- Agent / branch / worktree: `stage_6_reproduction`, `main`, primary checkout
  `D:/Codebase/MiniNet`; no branch/worktree switch, commit, or push.
- Stage 5 is pushed as `043be41`. Read the project rules, skill, plan, progress,
  architecture, and existing environment/database/test configuration.
- Docker Engine 29.9.3 and Compose 5.7.1 are available. Registry inspection verified
  Node 22.23.5 Bookworm slim and its multi-platform digest; PostgreSQL reuses the
  existing pinned 17.12 image. Docker startup-order documentation supports health
  dependencies and successful initialization before application startup.
- Implementing standalone production web and migration/seed image targets,
  default Compose with a named demo volume, and no required host Node or .env.
- Production build and clean-volume acceptance are in progress, not yet verified.
  Next concrete action: resolve build/runtime issues, exercise authentication and
  repeat initialization/restarts in a uniquely owned disposable demo project.

### 2026-11-29 - Stage 6 reproduction completed by subagent

- Agent / branch / worktree: `stage_6_reproduction`, `main`, primary checkout
  `D:/Codebase/MiniNet`; changes remain uncommitted/unpushed for parent review.
- Added `Dockerfile` and default `compose.yaml`: pinned Node 22.23.5 Debian/glibc
  and PostgreSQL 17.12 images, frozen pnpm dependencies, generated Prisma client,
  unprivileged standalone production server, short-lived migration/seed target,
  health/success dependencies and a persistent named demo volume. No teacher .env,
  host Node/Postgres or external account is required; only localhost app is exposed.
- Scoped standalone output to Docker through `MININET_STANDALONE=1`; normal local
  builds/start remain supported. Initialization directly calls installed Prisma
  CLI files to avoid pnpm 12 attempting runtime dependency changes in read-only
  image directories. Expanded `.dockerignore`; preserved developer env untouched.
  Named the dev Compose default separately and commented its optional project-name
  override in `.env.example` so fresh setups use distinct demo/dev project names.
- Added `scripts/test-compose.mjs` / `pnpm test:compose`: clean source copy with
  no environment/dependencies/build output, default-config checks, real literal
  startup under a unique project/free localhost port, seeded auth/security checks,
  three Chromium journeys, repeated initialization, actual app/DB recreation,
  unchanged data counts/user-ID fingerprint, session retention and logout revocation.
  Cleanup verifies owned container/volume labels and targets only its random project.
- Actual passing checks: `docker compose config --quiet`; image registry inspection;
  frozen Linux install and Prisma generation during image builds; production Docker
  acceptance exit 0; 3/3 container Chromium journeys; `pnpm lint`; boundary scan
  (36 files); `pnpm typecheck`; `pnpm format:check`; `pnpm test` (109/109); normal
  local `pnpm build`. No redundant separate 15-test DB integration rerun; previous
  Stage 5 evidence remains, and current Docker acceptance applied the real migration
  and exercised native hashing/Prisma/database I/O in Linux production containers.
- Initial build failed on a nonexistent `public/` folder; removed that copy because
  assets are in `app/`. Initial passing acceptance exposed pnpm reconciliation
  warnings under the unprivileged user; direct CLI invocation fixed them. Final
  source acceptance passed without these warnings. Final ignored summary log:
  `output/stage6-compose-acceptance.log` (`FINAL_COMPOSE_EXIT_CODE=0`). Full log and
  clean fixture use owned project `mininet-compose-test-adb32adc08e04555a44155e74039e17a`.
- All owned test containers/networks/volumes are removed; `docker compose ls` is
  empty. Normal built image caches and ignored source/log/screenshot artifacts
  remain. No broad prune, developer database reset, unrelated process shutdown,
  branch/worktree creation, commit, or push was performed.
- Updated teacher-first README, deployment/architecture/traceability/validation,
  MiniNet skill 1.5.0 and plan/status. Core ports/connectors/business logic, AGENTS,
  original reference PDFs and all earlier handovers are preserved. Remaining:
  parent review/publication, Stage 7 friends onward; no full-prototype claim.
  ARM/native Linux/macOS host runs, ACME parsing and rendered diagrams remain unverified.

### 2026-11-29 - Stage 6 parent review and publication authorization

- Agent / branch / worktree: parent agent, `main`, primary checkout
  `D:/Codebase/MiniNet`; the explicit user workflow exception remains active.
- Reviewed Docker stages/native dependencies/unprivileged runtime, startup health
  and initialization ordering, persistent volume and local defaults, acceptance
  runner isolation/cleanup, and teacher/developer documentation. No blocking
  findings or implementation changes were needed.
- Independently confirmed Dockerfile, Compose, Next config, acceptance script,
  package manifest and lockfile exactly match the final tested source fixture.
  Read successful acceptance summary and detailed initialization/recreation logs.
- Actual additional checks: Compose configuration passed; boundary scan passed
  for 36 source files; diff whitespace check passed; Compose inventory is empty;
  fetched remote `main` and confirmed no divergence before committing.
- Prior full Docker/browser/static/unit/build verification remains recorded above;
  it was not redundantly rerun. ARM/macOS/native Linux host execution and existing
  ACME/diagram limitations remain unverified.
- User authorized push after a successful review and delegation of Stage 7.
  Next concrete action: subagent implements friend management with safe search,
  canonical mutual relationships, UI, authorization and two-account verification.
  Stage 7 must remain uncommitted/unpushed for parent review.

### 2026-11-29 - Stage 7 implementation started

- Agent / branch / worktree: `stage_7_friends`, `main`, primary checkout
  `D:/Codebase/MiniNet`; no branch/worktree switch, commit or push.
- Stage 6 is published as `8cd333c`. Read project rules, skill, stage gate,
  architecture/contracts and real Storage/authentication/deployment paths.
- Implementing safe bounded search and FriendManager through existing ports;
  extending real partial composition without post/message placeholders. Existing
  canonical pair database constraints and repository operations are sufficient.
- Friends UI will retain the existing rose/navy tokens and type, using two clear
  sections, keyboard-accessible search/actions and visible loading/error states.
  Frontend-design/UI-UX guidance applied within this established visual direction.
- Next: implement and verify Stage 7 end to end. Gate is not yet satisfied.

### 2026-11-29 - Stage 7 friend management completed by subagent

- Agent / branch / worktree: `stage_7_friends`, `main`, primary checkout
  `D:/Codebase/MiniNet`; uncommitted/unpushed for parent review.
- Implemented real FriendManager/FriendLookup with validated target IDs, self-add
  rejection, target existence, actor-scoped mutual add/remove and safe sorted
  summaries. Existing canonical pair repositories/SQL constraints are unchanged.
- Added FriendRequests/facade and strict HTTP adapter; thin search/friend routes
  require current session identity and reject caller spoofing/query extras.
  Mutation Origin/JSON limits, no-store DTOs and cookie/session policy are preserved.
  `composeFriends` wires only real UserManager/FriendManager, without post/message
  placeholders. Protected `/friends` checks ApplicationAPI identity; browser data
  and mutations use HTTP. Added account navigation and responsive accessible UI.
- Public search trims text, rejects over 80 characters, excludes self and private
  email fields, and returns at most 20 public summaries. Empty text yields no data.
  UI refresh/reload obtains other-account changes; realtime remains outside scope.
- Passing checks: lint, typecheck, formatting, 43-file boundary scan, 128 unit
  tests, 21 real DB tests and local production build. Added a broad-search test
  after the initial 20-test DB run; reran that isolated suite successfully (21/21),
  with actual DB restart retaining 52 users and unchanged domain counts/fingerprint.
- Production Docker acceptance passed: fresh source/volume startup, committed
  migration/repeat seed, all four Chromium journeys, HTTP denial/safe DTOs,
  app/database recreation retaining data and session, then logout revocation.
  Two-account browser test proves mutual add/remove and mobile no-overflow;
  desktop/mobile screenshot inspection passed. No failed acceptance attempts.
- Ignored logs: `output/stage7-integration.log` and
  `output/stage7-compose-acceptance.log`, both final exit 0. Full Docker evidence
  project `mininet-compose-test-2046a4c7a1874f268331d0a8dcdd507c`; final integration
  project `mininet-test-047441a66d50417e8af30a325c5fa0d6`. Owned containers/networks/
  volumes were removed; no developer database reset or broad cleanup. Caches and
  ignored logs/source snapshots/screenshots remain; Compose inventory is empty.
- Updated skill 1.6.0, README, plan/status, friends guide, contracts/authentication/
  deployment/architecture/traceability and validation. Original PDFs, AGENTS, ADL,
  dependency versions/lockfile, schema/migration and all prior handovers preserved.
- Remaining: parent review/publication; Stage 8 posts/friend-only feed and Stage 9
  messaging. Existing ACME parser/diagram rendering and ARM/macOS/native Linux
  host execution limitations remain. No full-prototype completion claim.

### 2026-11-29 - Stage 7 parent review and publication

- Agent / branch / worktree: parent agent, `main`, primary checkout
  `D:/Codebase/MiniNet`; current user workflow exception remains active.
- Reviewed FriendManager canonical/actor-scoped operations, partial composition,
  search/friend facade and HTTP authorization/input handling, protected page/UI,
  two-account browser journey, and unit/real-database coverage. No blocking
  findings or code changes were needed.
- Independently confirmed all 50 application/browser/packaging files match the
  successful final container acceptance fixture. Read exit-0 Docker and isolated
  integration evidence, including persistence after actual recreation/restart.
- Additional checks passed: architecture boundaries across 43 source files,
  Compose configuration, diff whitespace; Docker inventory is empty. Fetched
  origin and confirmed local/remote main aligned before publication. Original
  rules/PDFs/ADL/schema/migrations/lockfile remain unchanged.
- Existing 128-unit/21-DB/four-browser/static/build evidence remains above;
  review required no implementation changes or redundant full test reruns.
- User authorized pushing all reviewed new updates. Git history and the remote
  branch record the resulting commit. Stage 8 posts/feed remains pending; no
  additional stage implementation or delegation is part of this request.

### 2026-11-29 - Stage 8 implementation started

- Agent / branch / worktree: `stage_8_posts_feed`, `main`, primary checkout
  `D:/Codebase/MiniNet`; user exception retained, no commit/push or branch switch.
- Stage 7 is published as `b5af5c8`. Read project rules/skill, architecture,
  plan/progress and existing Storage/authentication/friendship contracts.
- Implementing PostManager with Storage posts and the narrow FriendLookup only;
  existing feed cursor scopes and native post checks remain the persistence basis.
- UI preserves rose/navy tokens, Trebuchet/Segoe type, left-aligned readable
  content and mobile wrapping: composer before a simple chronological feed.
  Loading/errors and load-more use accessible visible feedback. Applied
  frontend-design/UI-UX guidance without adding a visual framework.
- Next: implement and verify all three post kinds and A/B/C friend-feed isolation.
  Stage 8 gate is not yet satisfied.

### 2026-11-29 - Stage 8 publications and friend feed completed by subagent

- Agent / branch / worktree: `stage_8_posts_feed`, `main`, primary checkout
  `D:/Codebase/MiniNet`; all changes remain uncommitted/unpushed for parent review.
- Implemented `src/components/post-manager/post-manager.ts` with domain validation
  for TEXT/IMAGE/LINK and fresh FriendLookup on every bounded feed page. Only
  Storage.posts and a projected getFriendIds interface are injected. Existing
  canonical friendships, feed author scopes/anchor checks and SQL constraints
  remain unchanged; no additional component, connector or architectural port.
- Added strict PostRequests facade/HTTP adapters and thin `/api/posts` and
  `/api/feed` routes. Caller identity comes from the validated session; forged
  author fields, extra/duplicate queries, invalid URLs/pages and cross-origin
  mutations are denied. Public author mapping and no-store responses preserved.
- Protected `/feed` and `FeedPanel` provide all-kind composer, safe text/media,
  author/timestamp, empty/loading/error states, refresh and load-more. Own posts
  are intentionally absent from one's own friends' feed. Old scoped cursors after
  membership changes clear stale pages and offer refresh. Login now lands on
  `/feed`; account/friends navigation and previous authentication tests adapted.
- Team policy choices: 500-character trimmed text/caption and 2048-character
  absolute HTTP(S) URL, no credentials/whitespace/control characters. Assignment
  reference: `docs/references/Projet ASA 2026- MiniNet.pdf`, page 1, EF-02/EF-03
  function descriptions, as indexed in traceability. No new assignment
  interpretation; uploads, direct post lookup/deletion and realtime remain out.
- Actual passing checks: lint, typecheck, formatting, 167 unit tests, 50-file
  boundary scan, 26 isolated PostgreSQL tests, local production build, final
  production Docker acceptance and all five Chromium journeys. Tests prove
  all three kinds, A/B/C isolation, tied pagination, own-post exclusion, removal
  invalidating old cursors, forged author/guest/revoked-session denial and safe
  output. 375px overflow passed; desktop/mobile screenshots visually inspected.
- PostgreSQL restart retained 56 users and all domain counts/fingerprint.
  Docker migration/repeat seed and actual app/DB recreation retained state and
  session; logout revoked it. Ignored logs: `output/stage8-integration.log`,
  `output/stage8-compose-acceptance.log`, `output/stage8-local-build.log`, each
  final exit 0. Final Docker fixture/log project:
  `mininet-compose-test-fffb8955b59844459e0e3dd7b9928fd0`.
- Initial DB attempt failed because Docker was stopped. Normal Desktop start
  recovered it; failed project `mininet-test-1e8d9d4a39974c1f91614078982cd3a2`
  had no containers/volumes. Successful isolated project
  `mininet-test-403b47845615465eb59e790e6e7e18bc` and final Docker project were
  cleaned with ownership safeguards; Compose inventory is empty. No reset/prune,
  WSL shutdown, unrelated process kill or developer database change.
- Updated README, MiniNet skill 1.7.0, plan/status, posts/feed guide, contracts,
  architecture/auth/friends guides, traceability and validation. Original PDFs,
  AGENTS, ADL, dependency lock, schema/migration and earlier handovers preserved.
- Remaining: parent review/publication, Stage 9 private messaging, then Stage 10
  final audit/report/demo. Existing ACME/diagram and alternative-host limitations
  remain; no claim of full prototype completion.

### 2026-11-29 - Stage 8 parent review and continued workflow

- Agent / branch / worktree: parent agent, `main`, primary checkout
  `D:/Codebase/MiniNet`; explicit main-checkout exception remains active.
- User requested continuing the staged implementation/publication/delegation
  workflow. Reviewed PostManager validation and narrow FriendLookup injection,
  authenticated facade/routes, safe feed/composer rendering, keyset isolation
  and friendship-removal tests. No blocking findings or code edits needed.
- Independently confirmed all 58 application/browser/packaging files match the
  passing final Docker fixture. Confirmed exit-0 Docker/integration evidence,
  26 DB tests and five browser journeys in logs. Prior 167-unit/static/build
  evidence remains recorded above; no redundant full pipeline rerun.
- Additional checks passed: 50-file boundary scan, Compose configuration and diff
  whitespace. Docker inventory is empty; fetched origin/main and confirmed no
  divergence. Rules, references, ADL, Prisma files and lockfile are unchanged.
- Publish reviewed Stage 8, then delegate Stage 9 messaging. Keep Stage 9 changes
  uncommitted/unpushed for parent review; Stage 10 final audit/report/demo remains.

### 2026-11-29 - Stage 9 messaging started

- Agent / branch / worktree: `stage_9_messaging`, `main`, primary checkout
  `D:/Codebase/MiniNet`; no branch/worktree switch or commit/push.
- Stage 8 is reviewed and pushed as `40f4c30`; Stage 8's table review wording
  is superseded by this publication evidence. Read rules/skill, plan/progress,
  architecture, domain/repository contracts and implemented composition.
- Implementing MessageService over users/conversations/messages only; no friendship
  dependency. Existing canonical pair, atomic first-message and scoped cursor
  repository guarantees will be reused. Stage 9 gate remains unverified.
- Next: implement participant authorization, HTTP/UI slice, then isolated database
  and production Docker/browser exchange/privacy/restart verification.

### 2026-11-29 - Stage 9 private messaging completed by subagent

- Agent / branch / worktree: `stage_9_messaging`, `main`, primary checkout
  `D:/Codebase/MiniNet`; uncommitted/unpushed for parent review.
- Added MessageService over users/conversations/messages only: distinct UUID
  recipients, nonblank trimmed content <=2,000 characters, existing atomic
  canonical pair/message writes, participant checks before history, indistinguishable
  missing/private 403 and bounded oldest-first conversation-scoped pagination.
  No friendship dependency or new schema/shared service operations.
- Added real full composeApplication runtime, ApplicationAPI facade/HTTP helpers,
  POST /api/messages, GET /api/conversations?recipientId and participant-only
  GET /api/conversations/[conversationId]/messages. Strict body/query shapes,
  exact Origin and current-session identity prevent actor/conversation spoofing.
  Posting to the guessed history URL is unsupported (405); supported writes can
  target only the caller's pair. Safe DTO/no-store/cookie policies preserved.
- Added protected /messages recipient search/history/composer and account/feed
  navigation; existing rose/navy design with frontend-design/UI-UX guidance.
  Oldest-first load-more, explicit reply refresh, empty/error/status states,
  safe literal user text and mobile wrapping. Recipient selection is local UI
  state; select the same user after reload to reopen persisted history.
- Actual passing checks: lint, typecheck, formatting, 58-file boundary scan,
  189 unit tests, 31 isolated PostgreSQL tests, local production build and final
  Docker acceptance with six Chromium journeys. Coverage includes concurrent
  first sends, outsider denial, cross-conversation/tied pagination, friendship
  removal continuity, spoofed sender/conversation denial and safe literal text.
  Desktop/mobile screenshots inspected; 375px overflow assertion passed.
- PostgreSQL restart retained 59 users and unchanged domain counts/fingerprint.
  Final Docker run proves both demo participants reread newly exchanged message
  IDs/content after app/database recreation, repeat initialization is safe,
  sessions persist and logout revokes. Logs: output/stage9-integration.log,
  output/stage9-local-build.log, output/stage9-compose-acceptance.log, all exit 0.
  Final Docker fixture/log: mininet-compose-test-e57a0ad3e6e4476eb720486ea8b6376d;
  DB project: mininet-test-291ffb11aa4946f6ac1ecaa40efa6d34.
- Initial Docker runs exposed two acceptance-harness issues after all six browser
  journeys passed: an idle keep-alive socket after synchronous browser execution,
  then an incorrect demo username assertion. Closed host request connections and
  used actual bob_demo identity. Corrected gate passed; strengthened it further to
  verify both participants' new exchange and reran successfully. No application
  acceptance failure is hidden; earlier failing owned projects were cleaned.
- All owned containers/networks/volumes removed; normal images/ignored artifacts
  remain. No developer DB reset, broad cleanup, unrelated app shutdown or branch
  switch. Updated skill 1.8.0, README, architecture/contracts/authentication/
  deployment/traceability, messages guide, plan/progress and validation.
  Previous handovers preserved verbatim; AGENTS/PDFs/ADL/shared contracts/schema/
  migrations/lockfile unchanged. Stage 10, ACME parser/diagram rendering and
  alternative-host execution remain unverified; no final prototype completion claim.

### 2026-11-29 - Stage 9 parent review and publication

- Agent / branch / worktree: parent agent, `main`, primary checkout
  `D:/Codebase/MiniNet`; explicit main-checkout exception remains active.
- User authorized pushing and continuing. Reviewed MessageService membership and
  actor/recipient-only writes, strict facade/HTTP adapters, full real composition,
  history/composer UI and actual exchange reread after container recreation.
  No blocking findings or implementation edits were needed.
- Confirmed all 67 application/browser/packaging files match the passing final
  Docker source fixture. Read successful Docker/integration logs: 31 DB tests,
  six browser journeys and both participants' new exchange persisted. Existing
  189-unit/static/local-build evidence is retained; no redundant full rerun.
- Additional checks passed: 58-file boundary scan, Compose configuration and diff
  whitespace. Compose inventory is empty; origin fetched and main had no divergence.
  Rules, reference PDFs, ADL, Prisma files and lockfile are unchanged.
- Publish reviewed Stage 9; delegate Stage 10 final conformance audit, complete
  browser journey, report and demo instructions. Stage 10 changes remain subject
  to review; existing parser/diagram/alternative-host limitations are explicit.

### 2026-11-29 - Stage 10 submission preparation started

- Agent / branch / worktree: `stage_10_submission`, `main`, primary checkout
  `D:/Codebase/MiniNet`; no commit/push or branch/worktree change.
- Stage 9 is published as `3352352`. Read the rules, MiniNet skill, stage gate,
  progress, corrected architecture and current traceability. Applying the PDF
  workflow for a French report with editable source and rendered visual checks.
- Auditing all five implemented functions and actual dependency graph; adding one
  complete cross-feature browser scenario and repeatable 10-15 minute demo guide.
  Final verification/report/diagram rendering are in progress, not yet complete.
- Next: consult original assignment deliverables, implement the integrated journey,
  render report/diagrams and run the final isolated production acceptance gates.

### 2026-11-29 - Stage 10 final conformance and submission completed

- Agent / branch / worktree: `stage_10_submission`, `main`, primary checkout
  `D:/Codebase/MiniNet`; no branch/worktree switch, commit, staging or push.
- Consulted assignment PDF pp.1-2 and visually inspected p.2: five functions,
  architecture/ADL/diagram/code traceability, 8-10 page report and 10-15 minute demo.
  Course p.2 interfaces/composition and scanned diagrams inspected; p.9 model /
  structure / behavior read. No new feature interpretation or invented identities.
- Added `tests/e2e/submission.spec.ts`: one browser registration/login, friendship,
  publication/contact feed, private exchange, outsider denial, friendship removal,
  preserved message access and logout journey. Existing focused coverage retained.
- Actual passing final checks: lint; typecheck; format; 189 unit tests; 58-file
  boundaries; 31 isolated PostgreSQL tests (restart retained 59 users/counts/IDs);
  seven production-container Chromium journeys; fresh-source/empty-volume startup;
  repeat initialization, actual app/DB recreation and both participants rereading
  newly exchanged message IDs/content; session retention/logout; local production
  build. Final ignored stage10 integration/Compose/build logs end exit 0.
- Docker fixture/log `mininet-compose-test-1d66a85a99764c74a99152f8db5ff884`;
  DB project `mininet-test-a591f6dd3a144287b78182765971d017`. Owned resources cleaned;
  normal caches/ignored source/log/QA artifacts remain. No developer DB reset or
  unrelated cleanup. No application/test acceptance failure occurred in Stage 10.
- Fixed stale planned/implemented wording, actor/repository sequence arguments,
  and optional profile/post operation annotations in architecture/ACME. Topology
  unchanged: 8 elements, 19 ports, 11 connectors, 22 resolved attachments. No
  functional/API/schema/dependency change; existing composition comment clarified.
- `scripts/audit-submission.mjs` checks model endpoints/graph/source exports/local
  links and common credential/env patterns; manual source audit confirms Storage
  ownership, session-derived callers, narrow FriendLookup and message privacy.
  It is not an ACME parser, sandbox or exhaustive secret scan; no such claims made.
- Added `docs/demo.md`, nine-page French `docs/report/mininet-report.md` and PDF,
  editable/export guide plus `scripts/build-report.py`. PDF has 2,400 extracted
  words; all nine Poppler PNG pages inspected, no clipping/overlap/missing content.
  Both architecture Mermaid sources rendered with local Mermaid 11.12.1 using
  `scripts/render-architecture.mjs`; .mmd/SVG/PNG deliverables inspected and tracked.
  Temporary tooling/QA stays ignored; teacher startup still requires only Docker.
- Updated README, skill 1.9.0, plan/status, architecture/traceability/validation and
  final-audit guide. Original PDFs, AGENTS, lockfile, Prisma schema/migration and
  previous dated handovers preserved. Report makes team choices/scope explicit.
- Final lint after adding the audit helper found one unused local variable;
  removed it and reran lint successfully. No application behavior changed.
- Remaining: parent review/publication and oral rehearsal. ACME parser validation,
  ARM/native Linux/macOS host execution and another human's rehearsal are not
  claimed. No additional planned implementation stage remains.

### 2026-11-29 - Final parent review and publication

- Agent / branch / worktree: parent agent, `main`, primary checkout
  `D:/Codebase/MiniNet`; user authorized the final push.
- Reviewed integrated browser journey, final audit/demo/export documentation,
  descriptive ACME corrections and composition comment. No blocking findings.
  Sampled rendered report page 5 visually; subagent's all-nine-page QA is recorded.
- Confirmed all 68 application/browser/packaging files match the successful final
  acceptance fixture. Reviewed exit-0 Docker evidence and retained the completed
  189-unit/31-DB/seven-browser/static/build checks without redundant reruns.
- Independently ran submission audit (8 elements/19 ports/11 connectors/22
  attachments, rendered-source synchronization, 112 local links, credential/env
  checks), 58-file boundaries and whitespace checks: passed. Docker inventory is
  empty; origin fetched and main had no divergence before publication.
- All planned implementation stages are complete. Remaining practical work:
  oral rehearsal and teacher-PC reproduction; compatible ACME parser validation
  and alternative host execution remain explicitly unverified. Git history and
  remote branch record publication; no additional implementation stage started.
- Staging exposed inherited PDF text treatment (`diff=astextplain`) and CRLF
  conversion warnings. Added `.gitattributes` with `*.pdf binary`, restaged the
  new report without text conversion and checked its index hash against raw file
  bytes. Original reference PDFs were not restaged or modified.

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

### 2026-12-06 - Simplification du README racine
- Agent / branche / worktree : agent principal, `main`, checkout principal `C:\dev\VisualStudioCode\coding\MiniNet`, conformément à l’exception utilisateur toujours active.
- Stage et statut : documentation; stages 1-10 restent complets, aucun statut de stage modifié.
- Terminé : README racine condensé aux trois éléments demandés (description du réseau social, commande Docker Compose et architecture C&C), avec diagramme Mermaid des six composants et leurs relations principales.
- Vérification : lecture préalable de `AGENTS.md`, `MiniNet-SKILL.md`, du plan, du dernier suivi, de l’architecture et de l’ancien README; `git status`, branches et worktrees consultés. Aucun test exécuté (modification documentaire uniquement).
- Restant / blocages : rien pour cette demande.
- Prochaine action : aucune.

### 2026-12-06 - README architecture and local setup expanded
- Agent / branch / worktree: primary agent, `main`, primary checkout `C:\dev\VisualStudioCode\coding\MiniNet`, under the user's active main-checkout exception.
- Stage and status: documentation only; stages 1-10 remain complete.
- Completed: expanded root README with component responsibilities, request and persistence flow, Docker startup, and local Node/PostgreSQL setup. Clarified that `pnpm db:up` uses Docker for PostgreSQL and documented using an independently installed PostgreSQL when avoiding Docker entirely.
- Verification: reviewed `package.json`, `.env.example`, deployment guide, prior progress, and architecture baseline. Ran `git diff --check`; no tests run for this documentation change.
- Remaining / blockers: none for the request.
- Next concrete action: none.

### 2026-12-06 - Reduce prototype and remove automated test tooling
- Agent / branch / worktree: primary agent, `main`, primary checkout `C:\\dev\\VisualStudioCode\\coding\\MiniNet`; the user's main-checkout exception remains active.
- Stage and status: scope reduction after Stages 1-10; historical stages remain complete, but their automated test suites are no longer included in the delivered prototype.
- Completed: removed `tests/`, test-only Compose setup, Vitest/Playwright configs and runner scripts; removed Vitest, Playwright, ESLint, and Prettier dependencies/scripts and their configs. Kept build/runtime configs, TypeScript, Prisma, and the static architecture boundary checker. Simplified traceability to requirement -> components/connectors -> code; revised the demo guide and report README to distinguish historical verification. Removed the Mermaid renderer and one-off submission audit scripts; checked-in diagrams remain.
- Verification: `pnpm remove -D @playwright/test eslint eslint-config-next prettier vitest` completed and removed 324 packages. `pnpm install --offline --force` completed with 238 packages; Playwright is absent from `node_modules` (Next declares it only as an optional peer). `pnpm check:boundaries` passed for 58 source files; `pnpm typecheck` passed; `pnpm build` completed and listed all app/API routes. `git diff --check` passed. No automated test suites were run. The removed submission audit was attempted and failed because its expected `docs/architecture/mininet.acme` file is absent; the existing architecture diagram is `mininet.uml`.
- Remaining / limitations: the ACME-source filename/content discrepancy and parser validation are outside this cleanup. The report PDF is an unchanged historical snapshot dated 2026-11-29; its README explains that its test tooling/results predate this cleanup.
- Next concrete action: none for the current request; reconcile the architecture source discrepancy separately if needed.

### 2026-12-06 - Home page header reflects the session
- Agent / branch / worktree: primary agent, `main`, primary checkout `D:\Codebase\MiniNet`, under the user's active main-checkout exception.
- Stage and status: UI bug fix after Stages 1-10; no stage status changed.
- Completed: `app/page.tsx` was fully static and always showed "Log in". The page is now dynamic. It resolves the optional session through `ApplicationAPI.requireIdentity(readSessionContext())`, the same entry used by `/account`; guests are not redirected. Signed-in users see `@username` linking to `/account`, plus `LogoutButton`, and the hero CTA changes to "Open your feed". Guests keep "Log in" and "Create your account". There is no new dependency or connector; `docs/architecture/contracts.md` and `docs/architecture/authentication.md` now record this optional use of the existing entry.
- Verification: `pnpm typecheck` passed. `pnpm check:boundaries` passed for 58 source files. Manual Playwright check against `pnpm dev` with a freshly migrated and seeded dev database: guest `/` shows "Log in"; after logging in as `alice_demo`, `/` shows `@alice_demo` and "Log out", and the CTA is "Open your feed"; after logging out, `/` shows "Log in" again. `pnpm build` was not run because the dev server was left running for user testing.
- Remaining / blockers: none for the request.
- Next concrete action: none.

### 2026-12-06 - Signed-in home shows the feed; shared app shell
- Agent / branch / worktree: primary agent, `main`, primary checkout `D:\Codebase\MiniNet`, under the user's active main-checkout exception.
- Stage and status: UI improvement after Stages 1-10; no stage status changed.
- Completed: `/account` was a bare welcome page with links. It is now the signed-in home: a greeting plus `FeedPanel` (composer and friends' feed). A new `src/ui/components/app-shell.tsx` gives `/account`, `/feed`, `/friends` and `/messages` the same layout: a profile card, navigation with SVG icons and `aria-current`, and a logout button kept apart from the navigation. On mobile this collapses to a compact header with a three-item navigation grid. A new `src/ui/components/avatar.tsx` shows decorative initials. `FeedPanel` was restyled: post cards with avatars, link-preview cards, a segmented post-type radio group, a character counter, skeleton loading and an empty state with a call to action. Its data and HTTP logic did not change. Pages pass only `displayName` and `username` to client components. `docs/architecture/posts-feed.md` was updated. Architecture, ports and connectors did not change. The ui-ux-pro-max skill's search script is missing from its install, so its rules (accessibility, 44px targets, navigation consistency, empty and loading states, no emoji icons) were applied by hand.
- Verification: `pnpm typecheck` passed. `pnpm check:boundaries` passed for 60 source files. Manual Playwright check on the dev server at 1440x900 and 390x844: Alice published text, link and image posts from `/account`; Bob's `/account` showed them as cards; `/messages` showed the shared navigation; logout from the sidebar worked; the browser console showed no errors. `pnpm build` was not run because the dev server is still running for user testing.
- Remaining / blockers: none for the request. The demo database now contains three extra posts by Alice from this check.
- Next concrete action: none.
- Follow-up (same day): at the user's request, `/` now redirects signed-in users to `/account`, their home feed. The signed-in header variant added earlier to `app/page.tsx` was removed, and guests see the unchanged landing page. `docs/architecture/contracts.md` and `authentication.md` were updated to match.

### 2026-12-06 - Messages inbox; own posts in feed
- Agent / branch / worktree: primary agent, `main`, primary checkout `D:\Codebase\MiniNet`, under the user's active main-checkout exception.
- Stage and status: feature refinement after Stages 1-10; no stage status changed.
- Completed (inbox): a new operation, `MessageServices.listConversations(actor, page)`, runs through every layer:
  - Domain `ConversationSummary` in `src/architecture/contracts/domain.ts`.
  - Repository port `ConversationRepository.listForParticipant` in `storage.port.ts`, implemented in `prisma-storage.ts`: participant-scoped, `(updatedAt, id)` keyset ordering, scoped cursor, latest message included.
  - Implementation in `message-service.ts`, which always uses the actor's own ID.
  - ApplicationAPI: DTO, facade and HTTP `"list"` operation, served by `GET /api/conversations` without `recipientId`.
  - `messages-panel.tsx` rewritten as an inbox (avatars, previews, Load more, skeleton/empty/error states) plus a conversation view (chat bubbles, Back, composer). Search moved under "New message".
  - No new component or connector and no migration. UML and Mermaid diagrams unchanged. `docs/architecture/README.md`, `messages.md` and `traceability.md` updated.
  - The planned two-pane desktop layout was replaced by one pane that switches between list and conversation, because the signed-in content column is `max-w-2xl`.
- Completed (feed): `PostManager.getFeed` now uses friend IDs plus the actor's own ID. Interpretation change: the assignment PDF (page 1, function 3: "consulter les publications de leurs contacts") is still met. Friends' posts are shown and unrelated users stay excluded, so this is not a global feed. Excluding own posts was a team MVP choice recorded in `posts-feed.md`, which is now updated along with the README scope list and EF-03. `feed-panel.tsx` prepends a new post after publishing, and its heading is now "Your feed".
- Verification:
  - `pnpm typecheck` passed. `pnpm check:boundaries` passed for 60 source files.
  - API checks with curl against the dev server: guest `GET /api/conversations` returned 401; `?userId=` and `?limit=500` returned 400; Alice listed Carol then Bob, newest first; Bob and Carol each saw only their own conversation with Alice; `limit=1` paging returned the second item and then no further cursor; reusing Alice's cursor with Bob's session returned 400.
  - Feed checks: Alice's feed includes her own posts; Carol (no friends) sees only her own new post; Alice's feed excludes Carol.
  - Playwright at 1440x900 and 390x844: the inbox renders; opening Bob, sending and going back moves Bob to the top; publishing on `/account` prepends the post; the console showed no errors.
  - `pnpm build` was not run because the dev server is still running for the user.
- Remaining / blockers: none. The demo database now has extra test messages and posts (Alice to Bob and Carol, and Carol's post).
- Next concrete action: none.

### 2026-12-06 - UI redesign ("Twilight" theme) and locked guest home
- Agent / branch / worktree: primary agent, `main`, primary checkout `D:\Codebase\MiniNet`, under the user's active main-checkout exception.
- Stage and status: presentation-only redesign; no stage status changed. No component, port, connector, API, repository or business-logic change.
- Completed:
  - **Theme and shared parts.** New palette in `app/globals.css`: indigo `#4f46e5` primary, a violet-to-pink brand gradient, cool neutrals, and AA-contrast semantic colour tokens. New `src/ui/styles.ts` (shared button, field, card and alert classes, plus relative-time helpers) and `src/ui/components/icons.tsx` (one outline icon family and the logo mark). `avatar.tsx` now uses gradient avatars. `logout-button.tsx` has full and icon variants.
  - **App layout.** `app-shell.tsx` was rebuilt: a sticky top bar, a left navigation sidebar, a right tips column on wide screens, and a mobile bottom tab bar. It also provides `PageHeader`.
  - **Panels.** `feed-panel.tsx` has a new composer (chips for post type, characters remaining, "Post"), post cards with a "You" badge and relative times, skeleton and empty states, and an "all caught up" end marker. `friends-panel.tsx` has a search icon, avatars, a friend grid and an inline confirm step before Remove. `messages-panel.tsx` was re-themed with gradient chat bubbles.
  - **Auth.** `auth-shell.tsx` is a split layout with a brand panel. `auth-form.tsx` has a password show/hide toggle and new styles; its submit logic is unchanged. Login and register pages rewritten.
  - **Pages.** `/account` has a profile header (cover, large avatar, join date, quick links). `/feed`, `/friends` and `/messages` use `PageHeader`.
  - **Guest home.** `/` for guests shows the pitch next to a blurred feed preview, with a sticky login card on top (`AuthForm`). The preview uses static fictional sample posts only; showing real posts to guests would need a new public-feed operation (an architecture change) and would leak friends-only content. `authentication.md` and `contracts.md` updated.
- Verification:
  - `pnpm typecheck` passed. `pnpm check:boundaries` passed for 62 source files.
  - The ui-ux-pro-max skill's search tooling is missing from its install (empty `data`/`scripts`), so its checklist was applied manually.
  - Playwright screenshots at 1440x900 and 390x844 covered the guest home (desktop and mobile), logging in from the guest card, `/account`, `/friends` (including the remove confirm, then Cancel), `/messages` list and chat, and `/register`. No console errors.
  - `pnpm build` was not run because the dev server is running for the user.
- Remaining / limitations: not checked in dark mode, because the app has no dark theme.
- Next concrete action: none.
- Follow-up (same day, user feedback): the user found the gradients excessive.
  - Gradients removed everywhere except the login/register brand panel, which the user asked to keep unchanged. The subtle fade over the guest preview also remains.
  - Now solid: logo mark, avatars (soft tones), profile cover (`accent-soft`), own chat bubbles (`accent`), guest headline and lock badge.
  - Removed the "A small social network" pill, the guest-home footer, and the "Private by design" side card.
  - The guest home now fits one desktop viewport without scrolling.
  - Profile action buttons moved below the cover banner.
  - Checks: `pnpm typecheck` and `pnpm check:boundaries` (62 files) passed; Playwright screenshots of `/account` and `/` at 1440x900 (the full-page capture is exactly 900px, so there is no scroll).
- Follow-up (same day): new `src/ui/components/auto-textarea.tsx` replaces the manually resizable text boxes. It grows with its content with no resize handle, up to a maximum height, then scrolls. Used for the message box (one line by default, up to 200px) and the post composer (up to 320px). Checks: `pnpm typecheck` and `pnpm check:boundaries` (63 files) passed. In Playwright, the message box measured 46px empty, 166px at 6 lines, and capped at 200px with scrolling at 14 lines, then returned to 46px when cleared.
- Follow-up (same day): fixed a layout shift between pages. Cause: the scrollbar appeared on long pages (Home) and disappeared on short ones (Friends, Messages), which moved the centered layout sideways. Fix: `scrollbar-gutter: stable` on `html` in `app/globals.css`. Check: in Playwright at 1440x900, the logo and sidebar navigation are at x=96.5px on `/account` (scrolling) and on `/friends` and `/messages` (not scrolling).

### 2026-12-06 - Architecture conformance check and dark mode
- Agent / branch / worktree: primary agent, `main`, primary checkout, under the user's main-checkout exception.
- **Conformance check against the assignment brief.** The copy in Downloads is byte-identical to `docs/references/Projet ASA 2026- MiniNet.pdf` (same SHA-256). Results:
  - **Passes**
    - Six components under `src/components/`.
    - Provided and required ports in `src/architecture/ports/`.
    - A single composition root (`src/infrastructure/composition/auth-runtime.ts`) that injects only interfaces. PostManager receives only `{ getFriendIds }`.
    - All five functions are present.
    - `pnpm check:boundaries` passes for 64 source files.
    - The UI rework touched only `app/` pages and `src/ui`; feature data still flows through `/api` routes, then the ApplicationAPI facade, then the components.
  - **Open issue: ACME file missing**
    - `docs/architecture/mininet.acme` (171 lines) was deleted in commit a86b9f1 on 2026-11-29 and replaced by `docs/architecture/mininet.uml` (PlantUML).
    - The brief (p. 2) asks for an architectural description such as an ACME specification of components, ports, roles and connectors, plus a UML/ADL diagram (p. 1: ACME, AADL, ArchiMate...).
    - The PlantUML diagram covers the "diagram" half but does not model ports or connector roles.
    - Links to `mininet.acme` are now broken in: `docs/architecture/README.md:329`, `final-audit.md:76`, `validation.md:42`, `docs/IMPLEMENTATION_PLAN.md`, `docs/report/README.md:7`, `docs/report/mininet-report.md:110`, and `AGENTS.md:222`.
    - If the file is restored from `a86b9f1^`, `MessageServices` also needs the new `listConversations` operation.
    - Not changed here; this awaits the user's decision.
- **Dark mode** (presentation only):
  - **Theme definition.** In `app/globals.css`: a `.dark` class-based variant, dark values for every colour token, and new `--color-on-accent` and `--color-selection` tokens. In dark mode the accent is lighter, so text on accent becomes dark to keep AA contrast.
  - **No flash on load.** `app/layout.tsx` runs an inline script before first paint that applies the saved theme (key `mininet-theme`), falling back to the OS preference.
  - **Toggle.** New `src/ui/components/theme-toggle.tsx`, a sun/moon button chosen by CSS so there is no hydration mismatch. It sits in the AppShell top bar and the guest home header.
  - **Login and register pages.** No toggle there, at the user's request to keep them unchanged; they still follow the saved theme.
  - **Other updates.** Avatars have dark tints. White text on the accent colour now uses the `on-accent` token.
- Checks:
  - `pnpm typecheck` passed. `pnpm check:boundaries` passed (64 files).
  - In Playwright (1440x900) the theme is applied on `/account` and `/messages`, persists across reloads, and toggles back to light with no console errors or warnings.
- Follow-up (same day): the guest home (`app/page.tsx`) no longer embeds the login form.
  - The header "Log in" now links to `/login`; "Sign up" goes to `/register`.
  - The card over the blurred preview is now a "Your feed is locked" prompt with a lock icon, "Log in" (`/login`) and "Create an account" (`/register`) buttons.
  - `authentication.md` and `contracts.md` updated.
  - Checks: `pnpm typecheck`; `pnpm check:boundaries` (64 files); Playwright clicked all four links and each reached the expected route.
- Follow-up (same day): removed the gradient brand panel from the login/register layout (`src/ui/components/auth-shell.tsx`). It now uses the site's solid theme: surface panel with a divider line, the standard logo, the headline with "A little closer." in accent, accent-soft icon chips and muted text. It follows dark mode too. Deleted the now-unused `.brand-gradient`/`.brand-text` classes and the brand-violet/pink tokens from `app/globals.css`. Gradients left: only the fade at the bottom of the guest home's blurred preview. Checks: `pnpm typecheck`; `pnpm check:boundaries` (64 files); Playwright screenshots of `/login` in light and dark at 1440x900.

### 2026-12-06 - Translate database setup scripts to English
- Agent / branch / worktree: primary agent, `main`, primary checkout `C:\dev\VisualStudioCode\coding\MiniNet`, under the user's active main-checkout exception.
- Stage and status: maintenance; Stages 1-10 remain complete with no stage status change.
- Completed: translated the user-facing messages in `scripts/setup-db.ps1` and `scripts/setup-db.sh` into English. Database setup commands and behavior were left unchanged.
- Verification: searched both scripts for the previous French message text; no matches found. No script execution or automated tests were run for this text-only change.
- Remaining / blockers: the two setup scripts were untracked before this change and remain untracked.
- Next concrete action: none.
- Follow-up (same day):
  - **Guest home:** removed the "Log in"/"Sign up" buttons from the header in `app/page.tsx`; the locked-feed card already provides both. The header now has only the logo and the theme toggle.
  - **Login/register left panel** (`src/ui/components/auth-shell.tsx`): the user rejected the dot texture and tilted mock-up and chose a bento feature grid instead:
    - The headline and a subtitle sit above four token-styled tiles: Feed (skeleton lines), Friends (overlapping avatars and a "+" chip), Messages (two chat pills) and "Private by default".
    - The decorative hints are `aria-hidden`.
    - No gradients; works in light and dark mode.
    - The whole column is centred in the panel (`max-w-xl`).
  - Checks:
    - `pnpm typecheck` and `pnpm check:boundaries` (64 files) passed.
    - Playwright screenshots of `/login` at 1920 (light and dark), 1280 and 1024x768, and of `/register` at 1280. No horizontal overflow at any width.
    - Two transient dev-overlay errors appeared while hot reload ran between edits; the final file compiles and renders.
- Follow-up (same day): the user found the bento grid too much and asked only for a more interesting background.
  - `auth-shell.tsx` is back to the simple panel (headline and three feature lines).
  - It now has a decorative `NetworkBackdrop` SVG on the right side of the panel: a faint "social graph" of 8 nodes linked by lines, drawn with theme tokens (`stroke-line`, `fill-surface`, `fill-accent-soft`), `aria-hidden`, no gradients.
  - Checks: `pnpm typecheck`, `pnpm check:boundaries` (64 files), and Playwright screenshots of `/login` at 1920 (light and dark), 1280 and 1024.
- Follow-up (same day): fixed the banner's bottom border showing through the profile avatar in dark mode. Cause: the dark avatar tints are translucent (`/15` alpha). Fix: `app/account/page.tsx` wraps the large avatar in an opaque `bg-surface` circle with the ring. Checks: `pnpm typecheck`; `pnpm check:boundaries` (64 files); Playwright crops of the `/account` profile header in dark and light.
- Follow-up (same day): browser-tab icon `app/icon.svg` (served by Next.js file metadata) redrawn to match the new `LogoMark`: three white dots on an indigo `#4f46e5` rounded square, replacing the old rose icon. Check: rendered at 128px and 16px in Playwright; pages link `/icon.svg` with a new content hash.
