# MiniNet requirement-to-architecture traceability

Status: architecture/contracts and Stage 4 persistence are implemented. Stage 5
implements EF-01 with real UserManager, HTTP adapters, and protected rendering;
verification passed and is recorded in PROGRESS.md. Stage 7 implements EF-05;
Stage 8 implements EF-02 and EF-03; Stage 9 implements EF-04.
Stage 6 packages that EF-01 slice in the production Docker application, with
automatic database initialization. [Deployment details](deployment.md) and
`scripts/test-compose.mjs` connect reproducible startup to actual Chromium
registration/login/logout, seeded login, cookie/origin checks, and data/session
retention after app/database container recreation. The six components and their
port/connector topology are unchanged.
Historical contract evidence alone does not mark a functional requirement complete.

Sources: [assignment brief](../references/Projet%20ASA%202026-%20MiniNet.pdf), page 1
for the five functions and page 2 for architecture/code conformance; the reviewed
report's section 3.6; and the [corrected architecture](README.md). The standalone
structural model is [mininet.acme](mininet.acme).

## Shared entry and persistence paths

Each browser feature starts at WebClient.HttpClient, attached to
RESTConnector.client. ApplicationAPI.HttpRequests attaches to RESTConnector.server.
ApplicationAPI means the route adapter plus its application facade, not two
separate architectural components.

For every protected operation, the facade uses UserCall to invoke
UserManager.UserServices.validateSession. UserManager uses RepoUser and Storage
to resolve session data. The resulting identity supplies the actor ID; submitted
target IDs never establish caller identity. Logout revokes the session through
UserServices.logout and clears the cookie at the HTTP boundary.

Each repository path below terminates at Storage.Repository. Storage.DatabaseAccess
attaches to DatabaseConnector.client and PostgreSQL.SQL to DatabaseConnector.database.
Shared validation, identity, and persistence paths are part of each requirement's
trace even when abbreviated in the following tables.

## Requirement ownership and architectural contracts

| ID | Capability and acceptance target | Owning business component / provided port | Required ports and connector instances | Implemented service operations |
|---|---|---|---|---|
| EF-01 | Register, authenticate, resolve session, log out; reject invalid/expired/revoked sessions | UserManager.UserServices | ApplicationAPI.UserOperations via UserCall; UserManager.StorageAccess via RepoUser; shared DatabaseConnector | register, authenticate, validateSession, logout |
| EF-02 | Persist short text, image-reference, and link posts associated with the authenticated author | PostManager.PostServices | ApplicationAPI.PostOperations via PostCall; PostManager.StorageAccess via RepoPost; shared session/database paths | validateSession, createPost |
| EF-03 | Return only friends' posts, newest first, with stable bounded pagination | PostManager.PostServices; FriendManager.FriendLookup provides the narrow lookup | PostCall; PostManager.FriendLookup via FriendLookupCall; RepoFriend for IDs; RepoPost for posts; shared session/database paths | validateSession, getFeed, getFriendIds |
| EF-04 | Two users exchange persisted private messages; a third user cannot read/write their conversation | MessageService.MessageServices | ApplicationAPI.MessageOperations via MessageCall; MessageService.StorageAccess via RepoMessage; shared session/database paths; no FriendLookup dependency | validateSession, sendMessage, getConversation, getMessages |
| EF-05 | Find users, add/list/remove immediate mutual friendships; reject self-add and duplicate pairs | FriendManager.FriendServices; UserManager.UserServices for public user search | FriendCall, RepoFriend; UserCall, RepoUser for search; shared session/database paths | validateSession, searchUsers, addFriend, removeFriend, getFriends |

## Implemented Stage 3 contract evidence

| Requirements | Actual contract/helper files | Actual checks | What remains unproven |
|---|---|---|---|
| EF-01 | `src/architecture/contracts/internal.ts`, `src/architecture/ports/component-ports.ts`, `src/components/application-api/ports.ts` | Typecheck; DTO/error tests in `tests/unit/application-boundary.test.ts`; composition test | Password hashing, session issuance/validation/revocation, browser auth |
| EF-02, EF-03 | `src/architecture/contracts/domain.ts`, `src/architecture/ports/component-ports.ts`, `src/architecture/ports/storage.port.ts` | Composition test verifies narrow FriendLookup and post storage; DTO/pagination helpers tested | Post/domain validation, friend lookup behavior, DB feed and stable cursor implementation |
| EF-04 | Message/conversation contracts in the shared domain/ports files, atomic createWithFirstMessage repository signature | Typecheck; composition confirms MessageService has no FriendLookup dependency; safe DTO tests | Real transaction atomicity, conversation uniqueness, membership authorization and messaging |
| EF-05 | FriendServices/FriendLookup and user-search signatures in component ports; canonical pair repository signature | Typecheck and factory wiring; architecture boundary fixtures | Mutual relationships, self-add/duplicate rejection, user search, UI |
| All | `src/infrastructure/composition/container.ts`, `scripts/check-boundaries.mjs` | `pnpm check:boundaries`; negative fixtures in `tests/unit/boundaries.test.mjs` and `tests/unit/composition.test.ts` | Actual implementation dependency graph and delegation behavior as modules/routes are introduced |

See [the contract guide](contracts.md) for internal authentication issuance versus
public wire DTOs and the static checker's deliberate limits.

## Implemented Stage 4 persistence evidence

| Requirements | Actual persistence implementation | Actual verification | What remains unproven |
|---|---|---|---|
| All | `prisma/schema.prisma`, `prisma/migrations/202611280001_initial/migration.sql`, `src/infrastructure/database/prisma-client.ts`, `src/components/storage/prisma-storage.ts` | `pnpm db:generate`, schema validation, empty database migrations, 11 tests in `tests/integration/storage.test.ts`, actual isolated PostgreSQL restart | Complete feature journeys and business authorization |
| EF-01 | User/session repository areas, normalized unique accounts, safe public selects and hashed-session rows | Account uniqueness/public mapping; session persistence/revoke/expiry cleanup; repeatable Argon2id seed | Registration/password verification/session validity decisions and HTTP cookies |
| EF-02, EF-03 | Post repository and `src/components/storage/cursor.ts` | Three post kinds; eligible-author restriction; stable timestamp/UUID paging; malformed/scope/deleted-anchor rejection | PostManager validation and authenticated friend-ID orchestration/UI |
| EF-04 | Canonical conversation native upsert plus message transaction; participant/immutable-pair SQL triggers | Concurrent first messages retain one conversation; rollback leaves no new empty conversation; nonparticipant insert fails; stable scoped message paging | Authentication, conversation read authorization, MessageService and UI |
| EF-05 | Canonical friendship native upsert/remove/list | Concurrent reversed calls retain one row; self/reversed native pair constraints; mutual lookup/removal | FriendManager caller authorization and user search/add/remove UI |

`scripts/test-storage.mjs` and `compose.test.yaml` provision a unique test database
and verify ownership before cleanup. The final restart run retained 23 users,
user-ID fingerprint, and unchanged post/friend/conversation/message counts. The
developer database was not reset. Cursor unit tests are in
`tests/unit/storage-cursor.test.ts`. These are repository guarantees, not completed
EF-01 through EF-05 journeys; see [storage.md](storage.md).

## Behavioral implementation and test evidence

All five requirements use actual paths below. The earlier Stage 3/4 tables are
historical snapshots of what those stages alone proved; their former gaps are
covered by the behavioral evidence here. Runtime uses `composeApplication`.

| ID / delivery stage | Implemented UI / HTTP entry | Actual code locations | Actual verification locations and behavior | State |
|---|---|---|---|---|
| EF-01 / Stage 5 | `/register`, `/login`, server-protected `/account`; `/api/auth/{register,login,session,logout}` | `app/api/auth/**/route.ts`; `src/components/application-api/{authentication-api,auth-http}.ts`; `src/components/user-manager/{user-manager,schemas}.ts`; `src/infrastructure/composition/auth-runtime.ts`; real Storage | `tests/unit/authentication.test.ts`: domain, facade, strict body/cookie/origin rules; `tests/integration/auth.test.ts`: real hashing, normalization, persisted sessions, expiry/revocation; `scripts/test-auth-http.mjs`: real HTTP and app restart; `tests/e2e/auth.spec.ts`: browser journey and secure cookies | Complete; 109 unit / 15 integration / 3 browser tests and production HTTP/restart checks pass; see PROGRESS.md |
| EF-02 / Stage 8 | Post composer on protected `/feed`; `POST /api/posts` | `app/api/posts/route.ts`; `src/components/application-api/{post-api,post-http}.ts`; `src/components/post-manager/post-manager.ts`; `src/ui/components/feed-panel.tsx`; Storage | `tests/unit/posts.test.ts`: three kinds, invalid URL/content, actor identity; `tests/integration/posts.test.ts`: real author/content persistence; `tests/e2e/posts.spec.ts`: publish all kinds | Complete; 167 unit / 26 integration / 5 container browser tests pass; see PROGRESS.md |
| EF-03 / Stage 8 | `/feed`; `GET /api/feed` | `app/api/feed/route.ts`; PostManager; FriendManager.FriendLookup; `composePosts`; Storage post queries/cursors | `tests/unit/posts.test.ts`: fresh narrow lookup and author restriction; `tests/integration/posts.test.ts`: tied stable pagination, unrelated/own-post exclusion, removal/scope invalidation; `tests/e2e/posts.spec.ts`: A/B/C feed isolation | Complete; production Docker/recreation/session and A/B/C browser gate pass |
| EF-04 / Stage 9 | `/messages`; `POST /api/messages`; `GET /api/conversations?recipientId=...`; `GET /api/conversations/:conversationId/messages` | `app/messages/page.tsx`; `app/api/messages/route.ts`; `app/api/conversations/route.ts`; `app/api/conversations/[conversationId]/messages/route.ts`; `src/components/application-api/message-api.ts`; `src/components/application-api/message-http.ts`; `src/components/message-service/message-service.ts`; `src/ui/components/messages-panel.tsx` | `tests/unit/messages.test.ts`: validation/membership/strict HTTP; `tests/integration/messages.test.ts`: canonical concurrency, scoped/tied history and friendship removal; `tests/e2e/messages.spec.ts`: exchange/outsider denial/reload; `scripts/test-compose.mjs`: newly sent message reread after recreation | Implemented; actual check evidence in progress/validation |
| EF-05 / Stage 7 | Protected `/friends`; `GET /api/users/search?q=...`; `GET/POST/DELETE /api/friends` with strict mutation `{ friendId }` | `app/api/users/search/route.ts`; `app/api/friends/route.ts`; `src/components/application-api/{friend-api,friend-http}.ts`; `src/components/friend-manager/friend-manager.ts`; `src/components/user-manager/user-manager.ts`; `src/infrastructure/composition/{container,auth-runtime}.ts`; `src/ui/components/friends-panel.tsx`; real Storage | `tests/unit/friends.test.ts`: validation, lookup, public mapping, HTTP/identity; `tests/integration/friends.test.ts`: canonical concurrency, mutuality, unrelated pairs, bounded public search and caller/revocation denial; `tests/e2e/friends.spec.ts`: two accounts add/remove, forged caller/origin denial and mobile layout | Complete; 128 unit / 21 integration / 4 browser tests, production build and Docker recreation/session checks pass; see PROGRESS.md |

## Supporting operations and cross-cutting evidence

- `tests/e2e/submission.spec.ts` is the integrated EF-01 through EF-05 journey:
  browser registration/login, mutual friend add, publication/contact feed,
  outsider isolation, private exchange, friend removal and logout. Production
  container execution and final audit results are recorded in validation/progress.

- getProfile/updateProfile and getPost/deletePost are secondary capabilities from
  the report. Their presence in the design is not a claim of assignment necessity
  or implementation. If exposed, test safe profile data, post visibility, and
  author-only deletion. They must not delay the five required functions.
- Public user search supports friend/recipient selection; it returns limited safe
  summaries through UserServices, without adding a seventh component.
- Stage 3 implemented framework-independent contracts, composition, and import
  restrictions; Stage 4 implemented Storage/migrations and transaction evidence.
- Stage 6 proves clean-container startup and persistence across restart; Stage 10
  consolidates all requirement and architecture-conformance evidence.
- Boundary checks now reject business imports of Next.js or Prisma, client imports
  of server infrastructure/contracts, private component imports, and direct web
  entry imports of business/persistence implementations. Composition tests verify
  PostManager receives only FriendLookup. These mechanisms are implemented in
  `scripts/check-boundaries.mjs`; actual social route delegation and
  runtime security are not proven by dependency analysis. Negative fixtures test
  private import, alias/barrel/dynamic import and transitive client violations.
- The topology/attachments and operation annotations were structurally checked
  during Stage 1. Stage 3 adds executable TypeScript contracts and source-boundary
  checks; neither stage proves runtime authorization or ACME parser compatibility.

## Maintenance rule

When implementing a requirement, replace proposed filenames with verified actual
paths, record exact commands/results, and link evidence from `docs/PROGRESS.md`.
Do not mark a function complete merely because its folders, routes, or stubs exist.
