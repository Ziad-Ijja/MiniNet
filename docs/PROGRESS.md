# MiniNet progress and handover

Last updated: 2026-11-29 (Europe/Paris).

## Current state

- Phase: Stages 1-5 complete. Real registration/login/session/logout and the
  server-protected account page run against Storage. Stage 6 packaging is next;
  friends, posts/feed, and messaging remain planned.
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
- Stage 4 details: [Storage/migration/test guide](architecture/storage.md).
- Stage 5 details: [authentication guide](architecture/authentication.md).
- Original assignment and course PDFs: [reference index](references/README.md),
  versioned in `docs/references/` for consultation when requirements are unclear.
- Delivery sequence and acceptance gates: [implementation plan](IMPLEMENTATION_PLAN.md).
- Developer setup and actual commands: [root README](../README.md). PostgreSQL
  runs through `compose.dev.yaml`; full app/database packaging remains Stage 6.
- Stages 1 and 2 were committed/pushed as `68db299` and `467eed8` on `main`.
  Stage 3 has been reviewed and its publication authorized by the user; the
  contracts were pushed as `4732567`. The user has authorized publication of the
  reviewed Stage 4 implementation, pushed as `2bcc1ec`. The user has authorized
  publication of reviewed Stage 5; Git history and the remote record its commit.
- Publication of this documentation baseline is authorized by the user. Git history
  and the remote branch record the resulting commit and publication state.

## Stage status

| Stage | Status | Completed evidence | Remaining work |
|---|---|---|---|
| 1 - Architecture | Complete | Corrected architecture/diagrams; standalone ACME; dedicated planned traceability; aligned MiniNet skill; source/BNF review and passing structural checks | No Stage 1 gate work remains; actual ACME parser validation and Mermaid visual rendering remain explicit limitations |
| 2 - Scaffold | Complete | Runnable Next.js/React/Tailwind landing; strict TS; pinned dependencies/lockfile; lint/format/Vitest; server env validation; healthy local PostgreSQL; setup README; passing checks | No Stage 2 gate work remains; full application packaging is Stage 6 |
| 3 - Contracts | Complete | Framework-independent domain/service/repository contracts; safe transport helpers; typed factory composition; AST boundary checker and negative tests; all checks passed | No Stage 3 gate work remains; implementations and runtime security remain later stages |
| 4 - Storage | Complete | Six-model Prisma schema/migration; typed repositories; canonical/participant constraints; atomic concurrent writes; scoped keyset cursors; repeatable seed; 74 unit and 11 isolated integration tests; actual restart proof | No Stage 4 gate work remains; business authentication/authorization remains Stage 5+ |
| 5 - Authentication | Complete | Real UserManager/facade/routes; protected SSR account page; safe cookies/input/origin checks; 109 unit tests, 15 isolated DB tests, 3 Chromium journeys; production app and DB restart proof | No Stage 5 gate work remains; publication authorized |
| 6 - Reproduction | Pending | Startup target documented | Docker build/Compose, migration/seed initialization, clean-volume verification |
| 7 - Friends | Pending | Design only | Search, mutual friendship operations, FriendLookup, UI and tests |
| 8 - Posts/feed | Pending | Design only | Three post kinds, friend-only feed, pagination, UI and tests |
| 9 - Messaging | Pending | Design only | Private conversations, membership enforcement, UI and tests |
| 10 - Submission | Pending | Deliverable expectations documented | Full checks, clean installation, final report, demo script and traceability audit |

## Next concrete actions

1. Stage 5 has passed parent review; publish the staged change when requested.
2. Continue with Stage 6 when requested: full-stack Dockerfile/Compose, initialization,
   fresh-volume startup and restart verification. Social features remain later work.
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
  dependency checks, plus schema/migrations and Prisma repository implementations.
  Stage 5 adds real UserManager, authentication HTTP routes and the protected
  `/account` journey. Production HTTP/Chromium tests verify identity/session
  boundaries. Real PostgreSQL tests verify hashes, constraints, mapping, transactions,
  scoped ordering, seed idempotency, and app/database restart persistence. Social
  business services and resource authorization remain later stages.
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
