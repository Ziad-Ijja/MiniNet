# MiniNet requirement-to-architecture traceability

Status: architecture baseline completed; all application code, routes, operation
signatures, and tests listed here are **planned, not implemented or executed**.
The owner components and port/connector paths are design decisions. Update each
row with real files and evidence as its implementation stage is completed.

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

| ID | Capability and acceptance target | Owning business component / provided port | Required ports and connector instances | Planned service operations |
|---|---|---|---|---|
| EF-01 | Register, authenticate, resolve session, log out; reject invalid/expired/revoked sessions | UserManager.UserServices | ApplicationAPI.UserOperations via UserCall; UserManager.StorageAccess via RepoUser; shared DatabaseConnector | register, authenticate, validateSession, logout |
| EF-02 | Persist short text, image-reference, and link posts associated with the authenticated author | PostManager.PostServices | ApplicationAPI.PostOperations via PostCall; PostManager.StorageAccess via RepoPost; shared session/database paths | validateSession, createPost |
| EF-03 | Return only friends' posts, newest first, with stable bounded pagination | PostManager.PostServices; FriendManager.FriendLookup provides the narrow lookup | PostCall; PostManager.FriendLookup via FriendLookupCall; RepoFriend for IDs; RepoPost for posts; shared session/database paths | validateSession, getFeed, getFriendIds |
| EF-04 | Two users exchange persisted private messages; a third user cannot read/write their conversation | MessageService.MessageServices | ApplicationAPI.MessageOperations via MessageCall; MessageService.StorageAccess via RepoMessage; shared session/database paths; no FriendLookup dependency | validateSession, sendMessage, getConversation, getMessages |
| EF-05 | Find users, add/list/remove immediate mutual friendships; reject self-add and duplicate pairs | FriendManager.FriendServices; UserManager.UserServices for public user search | FriendCall, RepoFriend; UserCall, RepoUser for search; shared session/database paths | validateSession, searchUsers, addFriend, removeFriend, getFriends |

## Planned implementation and test evidence

Paths below are targets and deliberately not clickable file links until the files
exist. HTTP route names and exact test filenames can evolve, provided the matrix
and architecture are updated together. Every row remains **not implemented**.

| ID / delivery stage | Planned UI / HTTP entry | Planned code locations | Planned verification locations and behavior | State |
|---|---|---|---|---|
| EF-01 / Stage 5 | `/register`, `/login`, protected landing; `/api/auth/{register,login,session,logout}` | `app/api/auth/**/route.ts`; `src/components/application-api/`; `src/components/user-manager/`; `src/components/storage/` | `tests/unit/user-manager.test.ts`: account/session rules; `tests/integration/auth.test.ts`: persisted login/logout and revocation; `tests/e2e/auth.spec.ts`: register/login/protected-page/logout flow | Planned; not implemented; no tests run |
| EF-02 / Stage 8 | Post composer on `/feed`; `POST /api/posts` | `app/api/posts/route.ts`; `src/components/application-api/`; `src/components/post-manager/`; `src/components/storage/` | `tests/unit/post-manager.test.ts`: three valid kinds, invalid combinations, actor identity; `tests/integration/posts.test.ts`: author/content persistence; `tests/e2e/posts-feed.spec.ts`: publish all kinds | Planned; not implemented; no tests run |
| EF-03 / Stage 8 | `/feed`; `GET /api/feed` | `app/api/feed/route.ts`; `src/components/post-manager/`; `src/components/friend-manager/`; `src/components/storage/` | `tests/unit/post-manager.test.ts`: narrow FriendLookup and author restriction; `tests/integration/feed.test.ts`: stable pagination, unrelated-user exclusion, friendship removal; `tests/e2e/posts-feed.spec.ts`: friend sees post | Planned; not implemented; no tests run |
| EF-04 / Stage 9 | `/messages`, conversation view; `/api/conversations/with/:otherUserId`, `/api/conversations/with/:otherUserId/messages`, `/api/conversations/:conversationId/messages` | `app/api/conversations/**/route.ts`; `src/components/application-api/`; `src/components/message-service/`; `src/components/storage/` | `tests/unit/message-service.test.ts`: membership; `tests/integration/messages.test.ts`: one canonical conversation, atomic first message, stable history; `tests/e2e/messages.spec.ts`: two-account exchange and third-user denial | Planned; not implemented; no tests run |
| EF-05 / Stage 7 | `/friends`; `/api/users/search`, `/api/friends`, `/api/friends/:friendId` | `app/api/users/search/route.ts`; `app/api/friends/**`; `src/components/user-manager/`; `src/components/friend-manager/`; `src/components/storage/` | `tests/unit/friend-manager.test.ts`: self-add, mutuality, removal; `tests/integration/friends.test.ts`: uniqueness and concurrent duplicate handling; `tests/e2e/friends.spec.ts`: add/remove reflected on both accounts | Planned; not implemented; no tests run |

## Supporting operations and cross-cutting evidence

- getProfile/updateProfile and getPost/deletePost are secondary capabilities from
  the report. Their presence in the design is not a claim of assignment necessity
  or implementation. If exposed, test safe profile data, post visibility, and
  author-only deletion. They must not delay the five required functions.
- Public user search supports friend/recipient selection; it returns limited safe
  summaries through UserServices, without adding a seventh component.
- Stage 3 implements framework-independent contracts, composition, and import
  restrictions; Stage 4 implements Storage/migrations and transaction evidence.
- Stage 6 proves clean-container startup and persistence across restart; Stage 10
  consolidates all requirement and architecture-conformance evidence.
- Add checks that business components do not import Next.js or Prisma, that
  PostManager receives only FriendLookup, that UI code cannot import server
  infrastructure, and that routes enter through ApplicationAPI. These checks are
  planned; no actual source dependency graph exists yet.
- The topology/attachments and operation annotations are structurally checked
  during Stage 1. This does not validate code conformance, authorization behavior,
  executable TypeScript contracts, or ACME parser compatibility.

## Maintenance rule

When implementing a requirement, replace proposed filenames with verified actual
paths, record exact commands/results, and link evidence from `docs/PROGRESS.md`.
Do not mark a function complete merely because its folders, routes, or stubs exist.
