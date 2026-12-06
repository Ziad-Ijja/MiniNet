# MiniNet: corrected component-and-connector architecture

Status: Stages 1-10 completed, including verified authentication, friend, post/feed and messaging slices
and production Docker reproduction. UserManager, the authentication facade/HTTP routes, and the
protected `/account` page use real Storage. Stage 7 adds FriendManager and
authenticated search/friend routes, documented in [friends.md](friends.md).
Stage 8 adds PostManager and the friend-only feed, documented in
[posts-feed.md](posts-feed.md). Stage 9 adds MessageService and private conversations,
documented in [messages.md](messages.md).
See [authentication.md](authentication.md) for paths and connector mapping. Parser and architecture-diagram
rendering limitations are recorded in [validation.md](validation.md).
Stage 10 adds the [final audit](final-audit.md), [report/editable sources](../report/README.md),
[demo guide](../demo.md), and [rendered diagrams](diagrams/components.svg).
ACME parser validation remains unperformed.

This document transcribes the architecture in the MiniNet report supplied as
`Oussalah_cours.pdf`, incorporating the corrections agreed during review. It
preserves the report's six core components and connector topology. Repository
paths, interfaces, tests, and full-stack deployment commands below describe targets
unless explicitly implemented in the scaffold. The root README and progress log
record currently executable commands and evidence.

## 1. Context and requirements

MiniNet is a small social network demonstrating component-and-connector (C&C)
architecture. Architectural clarity and conformance are the primary design goals.

| ID | Required function | Expected behavior |
|---|---|---|
| EF-01 | Registration and authentication | Create an account, log in, validate a session, and log out. |
| EF-02 | Short publications | An authenticated user publishes text, an image reference, or a link. |
| EF-03 | Contacts' feed | View friends' publications, newest first. |
| EF-04 | Private messaging | Send and retrieve persisted messages in a private conversation. |
| EF-05 | Friend management | Find users, add/remove friends, and list friendships. |

The assignment requires functional components, explicit communication connectors,
an architectural-language description, diagrams, a conforming prototype, and
architecture-to-code traceability. The specific stack, six-component decomposition,
and behavioral assumptions below are team choices rather than assignment mandates.

### Scope and assumptions

- Registration and login are public. Social operations require a valid session.
- Friendships are mutual and created immediately, with no request/acceptance flow.
- The feed contains friends' posts and the user's own posts; unrelated users'
  posts are excluded and a global feed is outside the baseline.
- Image publications store a URL/reference; uploading and storing files is excluded.
- Conversations have exactly two distinct participants. Only participants can
  access their messages; messages do not require real-time delivery.
- Profile display/editing and post lookup/deletion are supporting capabilities
  retained from the draft, secondary to the five required functions.
- Recommendations, event buses, distributed storage, notifications, and WebSockets
  are excluded from the MVP.

## 2. Style and technical realization

Implement a modular monolith using Next.js App Router, React, strict TypeScript,
PostgreSQL, and Prisma. Components are logical modules with explicit interfaces,
not separately deployed microservices. WebClient and PostgreSQL are boundary and
infrastructure elements outside the six core server-side components.

Use Zod for runtime boundary validation, opaque server-side sessions in HTTP-only
cookies, Argon2id password hashing, and Docker Compose. Automated test tooling was
removed on 2026-12-06 at the user's request; historical check results are recorded
in the progress log and are not part of the current prototype.

## 3. Components and ports

A provided port exposes a capability; a required port declares a dependency on a
capability. Port names identify architectural contracts, not necessarily individual
classes or files.

| Component | Responsibility | Provided ports | Required ports |
|---|---|---|---|
| ApplicationAPI | Receive HTTP input, resolve authenticated identity, delegate operations, map results/errors to HTTP | HttpRequests | UserOperations, PostOperations, FriendOperations, MessageOperations |
| UserManager | Accounts, credentials, public search, session creation/validation/revocation | UserServices | StorageAccess |
| PostManager | Validate publications, manage posts, construct the friends' feed | PostServices | StorageAccess, FriendLookup |
| FriendManager | Manage mutual friendships and expose narrow friend-ID lookup | FriendServices, FriendLookup | StorageAccess |
| MessageService | Resolve conversations, send/read messages, enforce participant access | MessageServices | StorageAccess |
| Storage | Persist domain entities, map database records, enforce transactional persistence | Repository | DatabaseAccess |

Boundary ports: WebClient requires `HttpClient`; PostgreSQL provides `SQL`.

### ApplicationAPI

Thin Next.js Route Handlers and the application facade together implement this
single architectural component. Handlers decode HTTP input and encode HTTP output;
the facade coordinates session validation and calls business service interfaces.
Neither layer owns business rules.

For protected operations, ApplicationAPI asks UserManager to validate the session
and passes the resulting actor ID into the relevant business operation. A request
may identify a target user or resource, but cannot assert the caller's identity.

Initially, browser feature reads and mutations use HTTP endpoints. Server-side
protected-page checks enter through the application boundary and UserManager.
Any later server-rendered feature loading must have its application-layer entry
documented; it must not access Storage or Prisma directly. Do not introduce
server-to-self HTTP calls solely to imitate the logical diagram.

### Business service contracts

The following operation names are the baseline. Stage 3 defines input/output
contracts in `src/architecture/ports/component-ports.ts`; authentication, friend
and post/feed implementations now run through those contracts. Stage 9 implements
messaging through the same contracts. Protected service calls receive an AuthenticatedActor returned by the
validated-session flow. Profile editing and direct post lookup/deletion remain
optional supporting capabilities.

| Provided port | Operations |
|---|---|
| UserServices | register, authenticate, validateSession, logout, searchUsers |
| PostServices | createPost, getFeed |
| FriendServices | addFriend, removeFriend, getFriends |
| FriendLookup | getFriendIds |
| MessageServices | sendMessage, getConversation, getMessages, listConversations |

`logout` revokes the session through UserManager and clears its cookie at the HTTP
boundary. `searchUsers` returns limited public summaries for finding friends or
message recipients. These operations complete the draft's lifecycle and UI support.
`UserProfileServices` and `PostLookupServices` are optional TypeScript extension
contracts; profile editing and direct post lookup/deletion are not implemented or
exposed as HTTP routes. Storage's lower-level support does not make them features.

PostManager receives only `FriendLookup`, not the concrete FriendManager or its
entire management interface. MessageService has no FriendLookup dependency: the
baseline does not require friendship to exchange private messages.

### Storage contract

`Repository` is a domain-oriented contract, composed of smaller repository
interfaces. Each business component should consume the portions it needs. Prisma
types, query objects, database records, and SQL must not leak through these ports.

| Repository area | Example capabilities |
|---|---|
| users | Create account; find by identity/email/username; search public summaries; update profile |
| sessions | Create; resolve by token hash; revoke; expire |
| posts | Create; retrieve; delete; list by author IDs with bounded pagination |
| friendships | Atomically create a canonical pair; remove pair; list connected user IDs |
| conversations | Resolve a canonical participant pair; find by ID; atomically create with first message |
| messages | Persist messages; list by conversation in stable order |

Storage implements database transactions, schema mapping, uniqueness handling, and
parameterized database operations. Domain components retain decisions such as
whether a requester may read a conversation or delete a post. Storage supports
these decisions without becoming the owner of all business logic.

The concrete [Stage 4 Storage implementation](storage.md) is now available:
`src/components/storage/prisma-storage.ts`, its private database adapter, the
Prisma schema/migration, and isolated integration tests. These implement repository
guarantees without implementing business authentication or resource authorization.

## 4. Connectors, roles, and attachments

| Connector family | Roles | Runtime meaning |
|---|---|---|
| RESTConnector | client, server | HTTP request/response with JSON DTOs and status codes |
| ProcedureCall | caller, callee | Typed in-process invocation with a returned result or error |
| RepositoryAccess | client, provider | Repository invocation through an injected persistence contract |
| DatabaseConnector | client, database | Prisma/PostgreSQL request/response, SQL transactions and constraints |

Internal interactions follow call/return semantics. JavaScript database work is
awaited; this does not introduce event-bus or fire-and-forget semantics. Connectors
need identifiable mechanisms and contracts, not empty classes named after links.

Each row below defines both attachments for one connector instance:

| Instance | Family | Requesting port -> role | Providing port -> role |
|---|---|---|---|
| RESTConnector | RESTConnector | WebClient.HttpClient -> client | ApplicationAPI.HttpRequests -> server |
| UserCall | ProcedureCall | ApplicationAPI.UserOperations -> caller | UserManager.UserServices -> callee |
| PostCall | ProcedureCall | ApplicationAPI.PostOperations -> caller | PostManager.PostServices -> callee |
| FriendCall | ProcedureCall | ApplicationAPI.FriendOperations -> caller | FriendManager.FriendServices -> callee |
| MessageCall | ProcedureCall | ApplicationAPI.MessageOperations -> caller | MessageService.MessageServices -> callee |
| FriendLookupCall | ProcedureCall | PostManager.FriendLookup -> caller | FriendManager.FriendLookup -> callee |
| RepoUser | RepositoryAccess | UserManager.StorageAccess -> client | Storage.Repository -> provider |
| RepoPost | RepositoryAccess | PostManager.StorageAccess -> client | Storage.Repository -> provider |
| RepoFriend | RepositoryAccess | FriendManager.StorageAccess -> client | Storage.Repository -> provider |
| RepoMessage | RepositoryAccess | MessageService.StorageAccess -> client | Storage.Repository -> provider |
| DatabaseConnector | DatabaseConnector | Storage.DatabaseAccess -> client | PostgreSQL.SQL -> database |

### Global configuration

Arrows show the direction of requests. Results and errors return to the caller.
Labels identify the connector instances in the attachment table.

```mermaid
flowchart TB
    WebClient[WebClient]
    subgraph Application[Next.js modular monolith]
        API[ApplicationAPI]
        Users[UserManager]
        Posts[PostManager]
        Friends[FriendManager]
        Messages[MessageService]
        Store[Storage]
        API -->|UserCall| Users
        API -->|PostCall| Posts
        API -->|FriendCall| Friends
        API -->|MessageCall| Messages
        Posts -->|FriendLookupCall| Friends
        Users -->|RepoUser| Store
        Posts -->|RepoPost| Store
        Friends -->|RepoFriend| Store
        Messages -->|RepoMessage| Store
    end
    WebClient -->|RESTConnector| API
    Store -->|DatabaseConnector| DB[(PostgreSQL)]
```

Security utilities, DTO mappers, and the dependency composition root are internal
implementation helpers, not additional core components. Keep their ownership and
dependencies clear when introducing them.

## 5. Corrected interaction: publishing a post

```mermaid
sequenceDiagram
    participant W as WebClient
    participant A as ApplicationAPI
    participant U as UserManager
    participant P as PostManager
    participant S as Storage
    participant D as PostgreSQL
    W->>A: POST /api/posts + session cookie
    A->>U: validateSession(token)
    U->>S: sessions.findByTokenHash(hash)
    S->>D: Read session and user
    D-->>S: Session and user records
    S-->>U: Session domain data
    alt Session missing, expired, or revoked
        U-->>A: Authentication failure
        A-->>W: HTTP 401
    else Session valid
        U-->>A: Validated user identity
        A->>P: createPost(actor, input)
        Note over P: Validate content and post kind
        P->>S: posts.create(actor.user.id, content)
        S->>D: INSERT post
        D-->>S: Created record
        S-->>P: Post domain object
        P-->>A: Created post
        A-->>W: HTTP 201 + safe post DTO
    end
```

Return arrows now point from callee to caller. The authentication read through
Storage is shown explicitly. Invalid content produces a domain validation error,
which ApplicationAPI maps to an appropriate HTTP response without inserting a post.

### Friend-feed interaction

After session validation, ApplicationAPI invokes PostManager.getFeed(actorId).
PostManager calls FriendLookup.getFriendIds(actorId), then requests posts restricted
to those author IDs through Storage. Storage applies ordering and bounded
pagination in the database query. No friends yields an empty friend feed.

### Private-message interaction

ApplicationAPI passes the validated actor and target recipient/conversation to
MessageService. MessageService verifies participant eligibility before reading or
writing messages. Storage atomically resolves/creates a unique conversation pair
and its first message when needed. Knowledge of a conversation ID is not permission
to read it. Removing a friendship does not delete existing private conversations.

## 6. Domain, identity, and persistence invariants

- Store password hashes, never plaintext passwords. Store session-token hashes;
  expose raw tokens only through HTTP-only cookies, never response DTOs or logs.
- Normalize account identifiers under a documented policy and enforce uniqueness.
- Friendships and conversations use canonical unordered user pairs, with distinct
  users, foreign keys, and uniqueness constraints against duplicate pairs.
- A message sender must be a conversation participant. Reads require membership.
- Text posts require non-empty text. Image/link posts require validated HTTP(S)
  references and may carry a short caption. Set explicit length limits in code.
- Restrict the feed to friend IDs with a stable timestamp/ID ordering.
- If post deletion is exposed, only the author may delete it. Direct post lookup
  observes the agreed author-or-friend visibility policy.
- Do not render user HTML or return credential/session internals. Map domain
  errors at ApplicationAPI; business components do not depend on HTTP status codes.

## 7. Architecture-to-code mapping

The following table maps architectural elements to their implemented locations.
One composition root accepts Storage and service factories, injects narrow required
interfaces, and gives their provided service interfaces to ApplicationAPI.

The four business implementations, full ApplicationAPI facade/HTTP routes,
Storage/database adapters and browser journeys are implemented. Runtime wiring
in `auth-runtime.ts` invokes `composeApplication` with real factories; the older
subset composition helpers remain available for focused use. See
[contracts.md](contracts.md) for exact files, identity/DTO separation, atomic
repository guarantees, import checking, and explicit limitations.

| Architectural element | Actual implementation |
|---|---|
| WebClient | `app/` pages and `src/ui/` React components |
| ApplicationAPI | `app/api/**/route.ts` adapters plus `src/components/application-api/` facade |
| UserManager | `src/components/user-manager/` |
| PostManager | `src/components/post-manager/` |
| FriendManager | `src/components/friend-manager/` |
| MessageService | `src/components/message-service/` |
| Storage | `src/components/storage/`, Prisma schema/migrations, and its database adapter |
| Shared domain types and ports | `src/architecture/` |
| Composition root | `src/infrastructure/composition/container.ts` |

Business modules must not import Prisma, SQL, Next.js, or private implementations
of other components. Shared contracts must not depend on implementation modules.
The database-client adapter remains part of Storage's boundary even if physically
placed under `src/infrastructure/database/`. Import checks must enforce these rules.

### Implemented requirement traceability

| ID | Components after ApplicationAPI | Main operations | Behavioral evidence |
|---|---|---|---|
| EF-01 | UserManager, Storage | register, authenticate, validateSession, logout | Account/session unit tests; persistence integration; browser login/logout |
| EF-02 | UserManager, PostManager, Storage | validateSession, createPost | Post-kind validation; persisted text/image/link posts through UI |
| EF-03 | UserManager, PostManager, FriendManager, Storage | validateSession, getFeed, getFriendIds | Friends' and own posts; stable ordering; unrelated user's posts excluded |
| EF-04 | UserManager, MessageService, Storage | validateSession, sendMessage, getConversation, getMessages, listConversations | Exchange between two accounts; denial to a third user; each user lists only their own conversations |
| EF-05 | UserManager, FriendManager, Storage | validateSession, searchUsers, addFriend, removeFriend, getFriends | Mutuality; duplicate/self-add handling; removal on both sides |

Matching folder names alone does not demonstrate conformance. The dedicated
[traceability matrix](traceability.md) records provided/required ports, connector
paths, actual code locations, and tests for EF-01 through EF-05.

## 8. ADL representation

The standalone [mininet.acme](mininet.acme) transcribes the report's topology with
the agreed corrections. Its eight modeled elements comprise six core components
plus WebClient and PostgreSQL. It declares the eleven connector instances and
twenty-two attachments specified in section 4.

UserServices includes logout and searchUsers; Repository annotations describe
domain-oriented capabilities rather than generic CRUD. Supporting profile/post
operations are identified as secondary. The `direction`, `operations`, and
`connectorFamily` properties are descriptive annotations, not automatic proofs of
interface compatibility. Four family names identify shared connector mechanisms;
the model does not claim to instantiate reusable ACME Connector Types.

The source uses explicit Role declarations and an Attachments block, with syntax
reviewed against the published CMU Acme/Armani BNF. ACME parser validation has not
been performed: no ACME parser is configured in this repository or available under
the checked command names on PATH. [Validation details](validation.md) distinguish
reference/structural checks from parser, diagram-rendering, and code validation.

## 9. Reproducible deployment target

Docker Compose runs two long-lived services: the Next.js application and
PostgreSQL. Logical component boundaries remain inside the application service.
A short-lived migration/seed service may initialize the database.

Startup: `docker compose up --build`, followed by opening `http://localhost:3000`.
The production Dockerfile/default Compose configuration now implement this path;
the [deployment guide](deployment.md) maps image targets, startup order, persistent
state, and the isolated acceptance runner. Fresh-source/empty-volume startup,
real browser authentication, repeat initialization, and container recreation with
data/session retention passed on Linux amd64 through Docker Desktop on Windows.

Dependencies/container versions are pinned. Compose waits for database readiness
and successful committed migrations/repeatable demo seeding before serving the
web application; data lives in a named volume. No cloud account or manually
installed Node/PostgreSQL is needed on the teacher's PC. The root README documents
Docker/Compose and initial internet requirements, startup/shutdown, and a separate
destructive reset. Isolate Compose project names, database state, and ports when
multiple Git worktrees run concurrently.

## 10. Corrections relative to the source drafts

| Draft issue | Corrected baseline |
|---|---|
| Report maps ApplicationAPI to handlers; skill introduces a facade | Both are implementation parts of one ApplicationAPI component |
| Skill ASCII diagram sends FriendLookup toward MessageService | PostManager requires FriendManager.FriendLookup |
| Sequence return arrows point toward callees | Results return from callee to caller; storage reads for session validation are visible |
| Storage described only as generic CRUD | Repository port exposes typed domain-oriented capabilities |
| Session revocation and user search lack explicit operations | UserServices includes logout and searchUsers |
| Browser HTTP path and server rendering left ambiguous | Browser features use HTTP initially; server-side entry paths must preserve and document the application boundary |
| Planned traceability could be mistaken for implementation | All paths/tests remain targets until verified against actual code |

## 11. Conformance evidence and source material

Verify provided/required interfaces, allowed imports, connector wiring, domain
tests with fake ports, PostgreSQL integration tests, and browser journeys for all
five requirements. Include invalid sessions, friend-feed isolation, and third-user
conversation denial. Run lint, type-checking, boundary checks, tests, a production
build, and a clean Docker startup before declaring the prototype complete.

Source material: the supplied `Oussalah_cours.pdf` project report (especially
sections 2, 3, and 4), the [original assignment brief](../references/Projet%20ASA%202026-%20MiniNet.pdf),
the [course material](../references/ASA-2.pdf), and the reviewed
`MiniNet-SKILL.md`. Corrections and reproduction decisions come from the team's
subsequent review. Repository-wide hard rules are recorded in `AGENTS.md`.
