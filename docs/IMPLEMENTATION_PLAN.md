# MiniNet implementation plan

Status: Stages 1-10 completed. The foundation, typed contracts/composition, import
boundaries, PostgreSQL Storage, authentication vertical slice, and Docker
reproduction, mutual friend management, publications and friend-only feed run.
Private messaging runs; final conformance checks, report and demo guide are complete.
Stage 10 passed parent review and publication is authorized. Evidence is recorded in
[architecture/validation.md](architecture/validation.md) and [PROGRESS.md](PROGRESS.md).

Architecture reference: [corrected C&C architecture](architecture/README.md).
Hard rules: [AGENTS.md](../AGENTS.md). Current status and handovers:
[PROGRESS.md](PROGRESS.md). The corrected architecture and explicit user
decisions take precedence over inconsistent diagrams or instructions in the
original implementation brief.

For the current planning work, the user explicitly requested an exception to the
branch/worktree rule: remain in the primary checkout on `main`, without creating
another branch or worktree. Keep that exception in effect for now, until the user
changes it; do not silently switch worktrees. The normal Gitflow policy remains
recorded in AGENTS.md.

Current scope decision (2026-12-06): the user clarified that the goal is a clear
architecture design and a minimal prototype, not a maintained production app.
Automated test suites and test/lint/format tooling were removed; preserve the
architecture-to-code traceability, static boundary checker, and files required to
run the prototype. Earlier stage gates and validation entries are historical.

## Delivery strategy

Build a modular monolith using Next.js App Router, React, strict TypeScript,
PostgreSQL, and Prisma. Deliver small, working increments through the actual
component interfaces. Add relevant tests with each feature and maintain architecture
traceability alongside code. Do not postpone architectural checks or reproducible
execution until the final presentation.

Keep these six components identifiable throughout:

`ApplicationAPI`, `UserManager`, `PostManager`, `FriendManager`, `MessageService`,
and `Storage`. PostManager uses FriendManager only through FriendLookup.

The stage gates below are acceptance targets, not reports of checks already run.
Do not mark a stage complete until its evidence exists. If a gate fails, fix or
explicitly document the remaining gap before building dependent work.

## Stage overview

| Stage | Outcome | Depends on | Status |
|---|---|---|---|
| 1 | Consistent architectural contracts and deliverables | Existing report and agreed corrections | Complete |
| 2 | Minimal application and development tooling | 1 | Complete |
| 3 | Domain ports, component wiring, boundary enforcement | 2 | Complete |
| 4 | Migrated database and working Storage | 3 | Complete |
| 5 | Complete authentication vertical slice | 4 | Complete |
| 6 | Reproducible containerized application | 5 | Complete |
| 7 | Complete mutual friend management | 5, 6 | Complete |
| 8 | Publications and friends' feed | 7 | Complete |
| 9 | Private messaging | 5, 6; follows 8 for delivery order | Complete |
| 10 | Submission verification, report, and demonstration | 1-9 | Complete |

## Stage 1 - Consolidate the architectural baseline

Deliverables:

- Use the corrected architecture document as the baseline for components, ports,
  four connector families, eleven connector instances, and twenty-two attachments.
- Extract the report's ACME description into `docs/architecture/mininet.acme`;
  incorporate logout, user search, and domain repository capabilities.
- Resolve syntax against the chosen ACME reference/tool. Record parser validation
  results, or explicitly record that parser validation was unavailable.
- Keep editable Mermaid topology and sequence diagrams with correct return arrows.
- Add `docs/architecture/traceability.md` with EF-01 through EF-05 and initially
  planned code/test locations. Mark planned evidence clearly.
- Reconcile the original MiniNet skill with the corrected architecture, especially
  ApplicationAPI ownership, FriendLookup direction, and optional supporting features.

Completion gate: all architectural representations agree; each required capability
has an owner, a provided port, required dependencies, and a planned evidence path.

Completed deliverables: corrected [architecture](architecture/README.md), standalone
[ACME model](architecture/mininet.acme), [traceability](architecture/traceability.md),
and aligned `MiniNet-SKILL.md`. [Validation record](architecture/validation.md)
documents source/BNF review and passing structural consistency checks. ACME parser
validation and Mermaid visual rendering were not performed; the former is explicitly
recorded as permitted by this stage's deliverable. Application evidence remains planned.

## Stage 2 - Scaffold a minimal runnable application

Deliverables:

- Next.js App Router, React, strict TypeScript, and pnpm with a committed lockfile.
- Compatible dependency/runtime versions recorded in repository configuration.
- ESLint, formatting, Vitest setup, and usable dev/build/lint/typecheck/test scripts.
- Minimal landing page; clear separation of React UI from architectural modules.
- `.env.example`, environment validation, ignored secrets/build outputs, and README.
- Local PostgreSQL Compose service to support development from the next stage.
- Exclude `worktrees/` from Docker contexts and applicable search/watch tooling.

Completion gate: the minimal app starts, lints, type-checks, and builds. Record
exact commands and results. Do not add placeholder feature modules to inflate scope.

Completed: Next.js/React/Tailwind landing page; strict TypeScript; pinned pnpm and
dependency lockfile; lint/format/Vitest setup; server-only environment validation;
local PostgreSQL Compose service; ignore configuration; and setup README. Lint,
type-check, formatting, nine configuration tests, production build, development/
production HTTP checks, responsive/keyboard browser checks, database health/SQL
connection, and invalid-environment startup rejection passed. See the Stage 2
handover in [PROGRESS.md](PROGRESS.md). Full application Docker packaging remains
Stage 6, and persistence/business behavior remains unimplemented.

## Stage 3 - Define domain contracts and component composition

Deliverables:

- Framework-independent domain types, safe DTOs, domain errors, and provided ports.
- UserServices includes registration, authentication, validation, and logout;
  distinguish public-profile/search support from the five required features.
- Required repository interfaces expose domain capabilities rather than Prisma
  queries; FriendLookup exposes only getFriendIds.
- One composition root wires implementations through interfaces. Add real
  implementations incrementally; do not wire fake success behavior as functionality.
- Import rules prohibit Next.js/Prisma in business components and private imports
  across components; shared contracts cannot import implementations.
- Define HTTP boundary/facade responsibilities, identity flow, error mapping,
  pagination DTOs, and the server-side protected-page entry path.

Completion gate: contracts type-check and boundary enforcement works; component
tests can supply fake required ports without importing framework/database code.

Completed: shared public/internal domain types, service/repository ports, domain
errors, safe DTO mappers, HTTP/facade context and identity contracts, pagination
limits, and `composeApplication(storage, factories)` without default business stubs.
`pnpm check:boundaries` uses the TypeScript AST/resolver with negative import-graph
fixtures. Lint, type-check, formatting, 58 tests, boundary checks, and production
build passed. See [contracts.md](architecture/contracts.md) and the progress log.
Database transactions, runtime identity/authorization, cursor query semantics, and
all social behavior remain later-stage work.

## Stage 4 - Implement Storage and relational persistence

Deliverables:

- Prisma schema and committed migrations for User, Session, Post, Friendship,
  Conversation, and Message.
- Canonical pair constraints for friendships and conversations, foreign keys,
  account/session uniqueness, and appropriate feed/message indexes.
- Storage repositories map records to domain types and encapsulate Prisma.
- Atomic operations for concurrent pair creation and conversation/first-message
  creation; document transactional guarantees at repository ports.
- Integration tests against an isolated PostgreSQL database/schema.
- Repeatable development seed data without real credentials or personal data.

Completion gate: migrations apply to an empty database; repository tests pass,
duplicates are constrained, and persisted data survives a restart.

Completed: six-model Prisma schema, committed initial migration with native CHECK/
participant constraints, server-only PrismaStorage/domain mapping, native concurrent
pair upserts and atomic conversation/message transactions, scoped keyset cursors,
repeatable Argon2id demo seed, and runner-owned isolated PostgreSQL tests. Frozen
install, generation/schema validation, lint/typecheck/formatting, 74 unit tests,
11 integration tests, boundary scan, and production build passed. Empty migrations,
seed CLI twice, and a real isolated database restart were verified. See
[storage.md](architecture/storage.md) and the progress log. Authentication and
other social behavior remain later-stage work.

## Stage 5 - Deliver registration, login, and logout (EF-01)

Deliverables:

- UserManager account normalization, uniqueness checks, Argon2id hashing, and
  opaque session creation/validation/revocation with hashed stored tokens.
- Thin authentication routes and ApplicationAPI orchestration/error mapping.
- Registration/login forms, logout, and a minimal protected landing page.
- HTTP-only cookies with explicit lifetime and environment-appropriate settings;
  server-side protection before protected content is returned.
- Tests for duplicate accounts, invalid credentials, unknown/expired/revoked
  sessions, logout, safe DTOs, and caller-ID spoofing attempts.

Completion gate: a browser user registers, logs in, opens a protected page, logs
out, and loses protected access. Database sessions persist across app restarts.

Gate satisfied 2026-11-29: 109 unit tests, 15 isolated PostgreSQL tests, production
HTTP checks, actual app-process/session restart, three Chromium journeys, and real
database restart passed. See PROGRESS.md and architecture/authentication.md.

## Stage 6 - Make execution reproducible early

Deliverables:

- Dockerfile builds and runs the Next.js application using locked dependencies.
- Compose runs the application and PostgreSQL, with health checks, migration
  initialization, repeatable seeding, and persistent database volume.
- One documented localhost URL and a startup target of `docker compose up --build`.
- README lists Docker prerequisites, initial internet requirement, demo accounts,
  startup/shutdown, logs, and a separately labelled destructive reset command.
- No external cloud services, developer-specific paths, or manual database setup.

Completion gate: from a fresh checkout and empty test volume, the documented
command starts a usable authentication demo. A normal restart preserves data.
Test a production build inside the container rather than only a development server.

## Stage 7 - Deliver friend management (EF-05)

Deliverables:

- Safe user search through UserManager and ApplicationAPI.
- FriendManager add/remove/list operations and narrow FriendLookup implementation.
- Friends page with search results, current friends, and useful empty/error states.
- Canonical mutual relationships, self-add rejection, and safe duplicate handling.
- Unit/integration tests plus a two-account browser journey.

Completion gate: adding a friend appears on both accounts; removing the friend
removes the relationship from both accounts. Actors cannot modify another user's
friend list by submitting a different caller ID.

Stage 7 evidence (2026-11-29): real FriendManager/partial composition, protected
friends page and strict search/friend HTTP adapters; 128 unit tests, 21 isolated
PostgreSQL tests and four production-container Chromium journeys passed. These
include canonical concurrent pairs, mutual add/remove, unrelated-pair isolation,
search privacy/limit, forged caller denial, fresh-volume startup and retained
data/session after container recreation. See [friends guide](architecture/friends.md)
and the progress record for exact commands and limitations.

## Stage 8 - Deliver publications and the friend feed (EF-02, EF-03)

Deliverables:

- PostManager validates text/image/link input and persists author-associated posts.
- Feed construction calls FriendLookup, then Storage restricted to friend IDs.
- Stable timestamp/ID ordering, bounded cursor pagination, and safe response DTOs.
- Feed page, post composer, author/timestamp display, and empty/loading/error states.
- Tests for all three post kinds, invalid content, ordering/pagination, and feed
  isolation. Test friendship removal changing feed eligibility.
- If direct post lookup/deletion is included, enforce author-or-friend visibility
  and author-only deletion; keep these secondary to required publishing/feed work.

Completion gate: account A publishes; friend B sees the post; unrelated account C
does not see it in the feed. Removing the friendship changes subsequent feed reads.

Stage 8 evidence (2026-11-29): real PostManager through narrow FriendLookup;
strict authenticated post/feed routes, protected composer/feed and bounded keysets.
167 unit tests, 26 real PostgreSQL tests and five production-container Chromium
journeys passed, including three post kinds, tied ordering, A/B/C isolation and
friend-removal cursor invalidation. See [posts/feed guide](architecture/posts-feed.md).

## Stage 9 - Deliver private conversations (EF-04)

Deliverables:

- MessageService resolves conversations, sends messages, and retrieves history.
- Exactly one conversation per canonical two-user pair; atomic first-message flow.
- Membership authorization before reads/writes; caller identity comes from sessions.
- Recipient selection, conversation view, message composer, stable history ordering,
  bounded pagination, and clear empty/error states.
- Unit/integration tests and a browser exchange between two accounts, with a third
  account explicitly denied conversation access.
- Preserve existing conversations when a friendship is removed; messaging does
  not depend on FriendLookup under the agreed baseline.

Completion gate: two accounts exchange and reread persisted messages after a
restart; a third account cannot retrieve the conversation by guessing its ID.

## Stage 10 - Verify conformance and prepare the submission

Stage 9 evidence (2026-11-29): MessageService, full real composition, strict
authenticated messaging routes and protected recipient/conversation UI. Passed
189 unit tests, 31 isolated PostgreSQL tests and six production-container browser
journeys. Both participants reread newly exchanged messages after actual app/DB
recreation; a third account cannot read or inject into their conversation.
See [messaging guide](architecture/messages.md) and progress/validation records.

Deliverables:

- A complete browser journey across registration/login, friendship, publication,
  friend feed, messaging, friendship removal, and logout.
- Passing relevant unit/integration/browser tests, import-boundary checks, lint,
  type-checking, and production build. Record exact commands and outcomes.
- Clean-volume installation and restart verification using the teacher-facing
  instructions. Report unavailable checks separately from failures.
- Traceability updated with actual files, operations, connector realization, and
  test references; no remaining planned paths presented as implemented evidence.
- Architecture report of approximately 8-10 pages synchronized with actual code,
  diagrams, ACME, assumptions, decisions, and remaining limitations.
- `docs/demo.md`: repeatable 10-15 minute script with seeded accounts and a concrete
  requirement -> port/connector -> code -> test walkthrough.
- Final audit for exposed secrets, direct database imports outside Storage,
  client-side identity trust, private-message access, and misleading completion claims.

Completion gate: all five requirements work through the browser, documented
architecture matches the implemented dependency graph, and another person can
reproduce the demo from the written instructions.

Stage 10 evidence (2026-11-29): integrated all-function browser journey; 189 unit,
31 PostgreSQL and seven production-container browser tests; lint/typecheck/format,
58-file boundaries, production builds and clean-volume/recreation proof passed.
Nine-page French report and editable sources, visually inspected Mermaid exports,
demo guide and final structural/source audit are available. See
[final audit](architecture/final-audit.md). No independent human rehearsal,
ACME parser validation or alternative-host runtime test is claimed.

## Scope control and progress recording

- Maintain `docs/PROGRESS.md` as the shared current-status and handover record.
  Update it for every meaningful change and before ending a working session;
  keep this plan's overview status synchronized when a stage status changes.
- UI polish, profile editing, and post deletion follow required functionality when
  time permits. Keep accessible labels, navigation, and feedback in the basic UI.
- Changes to components, connectors, or behavioral assumptions must update the
  architecture and traceability in the same change.
- Do not add a second backend framework, microservices, brokers, realtime features,
  upload storage, or recommendations without a separately agreed scope change.
- All planned stages have satisfied their gates and passed parent review.
  Further scope changes require explicit authorization.
