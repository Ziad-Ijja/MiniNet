---
name: mininet-codebase
version: 1.9.0
description: Instructions for an AI coding agent to design, implement, test, and document the MiniNet component-and-connector social-network prototype.
language: en
---

# MiniNet — Codebase Generation Skill

## Active user scope override (2026-12-06)

The user clarified that MiniNet is coursework focused on architecture design and a
minimal prototype, not a maintained production application. Automated unit,
integration, and browser suites and their dedicated tooling have been removed.
This explicit decision supersedes test and lint/format tooling requirements in
this historical implementation guide. Preserve the running app, required runtime
configuration, architecture artifacts, and requirement-to-code traceability.
Historical validation records describe checks run before the tooling was removed.

> **Purpose:** This file is the implementation brief and operating contract for an AI coding agent. Follow it when creating or modifying the MiniNet repository. The result must be a working, understandable prototype whose code structure can be traced back to the component-and-connector (C&C) architecture.

Read `AGENTS.md`, `docs/PROGRESS.md`, `docs/IMPLEMENTATION_PLAN.md`, and
`docs/architecture/README.md` before working. They record the corrected design,
current scope, workflow exception, and shared handover requirements. The original
assignment/course PDFs are in `docs/references/`. Team technology choices and
supporting features below are not additional assignment requirements. All code
examples and proposed paths are design targets until actually implemented.

Current implementation: all six components use real adapters. Runtime
`composeApplication` assembles UserManager, FriendManager, PostManager and
MessageService with the full HttpRequests facade. PostManager receives only
Storage.posts and a narrow FriendLookup; messaging has no friendship dependency.
Earlier subset factories remain available. See `docs/architecture/messages.md`
for implemented messaging routes, membership checks and oldest-first pagination. See
`docs/architecture/friends.md` for friend/search routes and ownership.
Dynamic `/account`, `/friends`, `/feed` and `/messages` pages enter ApplicationAPI.requireIdentity;
login now lands on `/feed`. See `docs/architecture/posts-feed.md` for the three
post kinds, 500-character text/caption and 2048-character HTTP(S) reference limits,
friend-only pagination and safe media rendering. Business modules may use
Zod alone as a neutral validator; shared contracts remain dependency free.
Stage 6 adds `docker compose up --build` for the production local demo. See
`docs/architecture/deployment.md`. Docker alone enables the teacher setup; the
developer Node/pnpm workflow remains separate.

Stage 10 records the historical final audit in `docs/architecture/final-audit.md`. Submission sources:
`docs/report/mininet-report.md` and its nine-page PDF, `docs/demo.md`, and rendered
Mermaid exports under `docs/architecture/diagrams/`. Keep sources/exports
synchronized; never claim the unperformed ACME parser check passed.

## 0. Instructions to the coding agent

You are implementing a university software-architecture project, not building a production-scale social network.

Your priorities, in order, are:

1. Respect the functional scope defined by the project brief.
2. Preserve the C&C architecture and make its boundaries visible in the source code.
3. Deliver a working end-to-end web prototype.
4. Provide tests and reproducible setup instructions.
5. Keep the implementation small enough for two Master's students to understand, explain, and demonstrate in a 10–15 minute presentation.

### Mandatory working rules

- Inspect the existing repository before creating, renaming, or replacing files.
- If a repository already exists, preserve valid work and adapt it. Do not blindly scaffold over it.
- Implement the complete vertical slice for each feature: UI → HTTP API → `ApplicationAPI` → business component → `Storage` → PostgreSQL.
- Do not create empty placeholder modules merely to make the folder tree look architectural. Every module must have a real responsibility.
- Do not put domain rules in React components or route handlers.
- Do not allow business components to import Prisma, the Prisma client, SQL queries, or Next.js APIs.
- Do not let one business component access another component's private implementation. Use its declared port/interface.
- Do not turn the monolith into microservices. Components are logical modules in one deployable application.
- Do not add a message broker, event bus, WebSocket server, recommendation engine, distributed database, or notification subsystem for the MVP.
- Do not claim that ACME has been parser-validated unless an actual ACME parser has been run successfully. A TypeScript build is not ACME validation.
- Keep architectural documentation synchronized with code. When a component, port, operation, connector, or dependency changes, update the architecture documentation and traceability matrix in the same change.
- Prefer the simplest implementation that satisfies the stated requirements. Explain any unavoidable deviation instead of silently changing the architecture.

### Definition of done

The project is complete only when:

- all five functional requirements work through the browser;
- data persists in PostgreSQL across restarts;
- authentication and authorization checks are enforced on the server;
- the six core architectural components are identifiable in the code;
- the four connector families are identifiable in the implementation;
- business modules do not access the database except through `Storage`;
- unit/integration tests cover the principal business rules and security boundaries;
- lint, type-check, tests, and production build pass;
- setup, migration, seed, and execution steps are documented;
- `docker compose up --build` runs the application and PostgreSQL from a clean checkout with documented Docker/internet prerequisites;
- a demonstrator can explain the correspondence between one requirement, the architecture, and the code.

---

## 1. Project subject and scope

### 1.1 Subject

Build **MiniNet**, a small social-network application. Users must be able to:

1. register and authenticate;
2. publish short content in the form of text, an image reference, or a link;
3. consult the publications of their contacts;
4. send and receive private messages;
5. add and remove friends.

A minimal web interface is sufficient. The objective is not visual richness or production-scale functionality. The primary educational objective is to demonstrate a coherent architecture based on components and connectors and to show that the code follows that architecture.

### 1.2 Functional requirements

Use these identifiers consistently in code comments where useful, tests, documentation, and the traceability matrix.

| ID | Requirement | Acceptance condition |
|---|---|---|
| EF-01 | Registration and authentication | A visitor can create an account, log in, maintain a session, and log out. |
| EF-02 | Content publication | An authenticated user can publish a short text, an image URL, or a link URL. The publication is persisted and associated with its author. |
| EF-03 | Contact feed | An authenticated user can consult publications authored by their friends, ordered newest first. |
| EF-04 | Private messaging | An authenticated user can start or open a private conversation, send messages, and read messages in conversations in which they participate. |
| EF-05 | Friend management | An authenticated user can find another user, add them as a friend, view their friends, and remove a friend. The friendship is mutual. |

### 1.3 Explicit MVP assumptions

Treat the following as the agreed baseline unless the project owners explicitly change it:

- Registration and login are public operations. Feed, publication, friend management, profile access, and messaging require a valid session.
- A friendship is mutual and is created immediately when a user adds another user. There is no friend-request/acceptance workflow.
- A user cannot add themselves as a friend.
- The feed contains posts from the current user's friends. Do not silently turn it into a global public feed.
- The feed is ordered by `createdAt` descending, with a stable secondary ordering by ID.
- Image and link posts store a URL/reference only. **File upload and physical media storage are out of scope.**
- Private messages are persisted and retrieved on demand. Real-time delivery, typing indicators, read receipts, and push notifications are out of scope.
- A conversation is private to its two participants. A user must never read another user's conversation by guessing an identifier.
- The MVP may include simple profile display/update and user search as supporting operations needed by the interface. These do not replace or expand the five core requirements.

### 1.4 Explicitly out of scope

Do not implement these unless separately requested:

- microservice deployment or distributed service discovery;
- event-driven architecture, publish/subscribe, or message brokers;
- recommendation or ranking algorithms;
- distributed storage or object-storage upload pipelines;
- real-time messaging using WebSockets or Server-Sent Events;
- advanced moderation, reporting, blocking, or admin dashboards;
- OAuth/social login;
- production-grade observability infrastructure;
- complex privacy settings or configurable public/private audiences.

---

## 2. Architectural baseline: Components and Connectors

### 2.1 Architectural style

Use a **Component-and-Connector (C&C) architecture implemented as a modular monolith**.

The components are logical units inside one Next.js application and one server process. They are not independently deployed services. The architecture must still make their provided and required interfaces explicit.

The six core components are:

1. `ApplicationAPI`
2. `UserManager`
3. `PostManager`
4. `FriendManager`
5. `MessageService`
6. `Storage`

The architectural model also shows two boundary/infrastructure elements:

- `WebClient`: the browser-facing client, external to the six core server-side components;
- `PostgreSQL`: the database engine, accessed only through `Storage`.

Do not count `WebClient` or `PostgreSQL` as additional business components.

### 2.2 High-level dependency structure

```text
WebClient -- HTTP --> ApplicationAPI (route adapters + application facade)
                         |-- UserCall ------> UserManager
                         |-- PostCall ------> PostManager
                         |-- FriendCall ----> FriendManager
                         `-- MessageCall ---> MessageService

PostManager -- FriendLookupCall/getFriendIds --> FriendManager.FriendLookup

UserManager    -- RepoUser ----> Storage
PostManager    -- RepoPost ----> Storage
FriendManager  -- RepoFriend --> Storage
MessageService -- RepoMessage -> Storage
Storage -- DatabaseConnector/SQL --> PostgreSQL
```

The diagram is conceptual. The authoritative dependencies are the component ports and connector attachments below.

### 2.3 Component contracts

#### `ApplicationAPI`

**Responsibility:** Receive HTTP requests, validate/normalize request data, resolve the authenticated identity when required, invoke the appropriate business component, and translate results/errors into HTTP responses.

**Provided port:**

- `HttpRequests`: the REST-facing entry point exposed to `WebClient`.

**Required ports:**

- `UserOperations` → `UserManager.UserServices`
- `PostOperations` → `PostManager.PostServices`
- `FriendOperations` → `FriendManager.FriendServices`
- `MessageOperations` → `MessageService.MessageServices`

**Rules:**

- Route handlers and the application facade together implement the single architectural `ApplicationAPI` component. Handlers delegate to its facade; neither owns business logic.
- `ApplicationAPI` reads the session cookie and asks `UserManager` to validate it.
- It passes the resulting server-validated `userId` to protected business operations.
- It must never trust a `userId` supplied by the browser as the identity of the caller.
- It may validate DTO shape at the boundary, but domain invariants remain in the responsible business component.
- It maps domain errors to stable HTTP status codes and response bodies.

#### `UserManager`

**Responsibility:** User accounts, credential verification, sessions, and basic profiles.

**Provided port:** `UserServices`

Required operations:

- `register(input)`
- `authenticate(credentials)`
- `validateSession(token)`
- `logout(token)` — revoke the session; the HTTP adapter clears its cookie.

Secondary operations retained from the report, implemented only when needed:

- `getProfile(userId)`
- `updateProfile(userId, input)`

Supporting operation for the friend-management UI:

- `searchUsers(query, currentUserId)` — returns a limited list of public user summaries; never exposes email addresses, password hashes, or session data.

**Required port:**

- `StorageAccess` → `Storage.Repository`

**Rules:**

- Normalize email addresses before uniqueness checks and persistence.
- Store password hashes only; never store or log plaintext passwords.
- Own session creation, validation, expiry, and revocation.
- Return a validated user identity from `validateSession`; return an unauthenticated result for unknown, expired, or revoked sessions.
- Do not implement authorization for posts, friendships, or conversations here. Those domain-specific checks belong to their owning components.

#### `PostManager`

**Responsibility:** Create, retrieve, delete, and list posts; build the authenticated user's friend feed.

**Provided port:** `PostServices`

Required operations:

- `createPost(authorId, input)`
- `getFeed(userId, pagination)`

Secondary operations retained from the report, not prerequisites for the five core functions:

- `deletePost(actorId, postId)`
- `getPost(viewerId, postId)`

**Required ports:**

- `StorageAccess` → `Storage.Repository`
- `FriendLookup` → `FriendManager.FriendLookup`

**Rules:**

- The author ID comes from the authenticated identity supplied by `ApplicationAPI`, not from a user-controlled request field.
- Validate the post-kind invariants before persistence.
- A feed contains only posts from the current user's friends, sorted newest first.
- Apply pagination in the storage query; do not load the complete post table into memory.
- A user may delete only their own post.
- If `getPost` is exposed to the UI, allow access only to the author or an eligible friend under the MVP visibility rule.

#### `FriendManager`

**Responsibility:** Create, remove, and list mutual friendship relationships.

**Provided ports:**

- `FriendServices`: `addFriend(userId, friendId)`, `removeFriend(userId, friendId)`, `getFriends(userId)`
- `FriendLookup`: `getFriendIds(userId)`

**Required port:**

- `StorageAccess` → `Storage.Repository`

**Rules:**

- Reject self-friendship.
- Treat a friendship as undirected/mutual. One relationship record represents both directions.
- Prevent duplicate relationships, including concurrent duplicate requests.
- `getFriends` and `getFriendIds` must return only the users connected to the requested user.
- Removing a friendship removes it from both users' friend lists and therefore from each other's feed.
- Do not make `PostManager` depend on the complete `FriendServices` interface. It must use only `FriendLookup`.

#### `MessageService`

**Responsibility:** Send messages, resolve conversations, and retrieve conversation messages.

**Provided port:** `MessageServices`

Required operations:

- `sendMessage(senderId, recipientId, input)`
- `getConversation(requesterId, otherUserId)`
- `getMessages(requesterId, conversationId, pagination)`

**Required port:**

- `StorageAccess` → `Storage.Repository`

**Rules:**

- A conversation contains exactly two distinct users in this MVP.
- The service may create a conversation when the first message is sent, or return an existing conversation for that participant pair.
- Only one conversation may exist for a given unordered pair of users.
- Every message has one sender who must be one of the conversation participants.
- Before returning a conversation or its messages, verify that the requester is one of its participants.
- Never trust a participant ID from the request as proof that the requester is authorized.
- Messages are ordered oldest first within a conversation page, with stable cursor pagination.
- Friendship is not required to exchange messages in this baseline. MessageService has no FriendLookup dependency, and removing a friendship does not delete an existing conversation.

#### `Storage`

**Responsibility:** Centralize persistence and hide Prisma, SQL, database schema details, and the PostgreSQL driver from business components.

**Provided port:** `Repository`

The TypeScript implementation should expose domain-oriented repository methods through one injected storage port, for example:

- `users`: create, find by ID/email/username, search public profiles, update profile;
- `sessions`: create, find by token hash, delete/revoke, delete expired sessions;
- `posts`: create, find by ID, delete, list by author IDs with pagination;
- `friendships`: create-if-absent, delete, list friends, get friend IDs;
- `conversations`: find-or-create by participant pair, find by ID, list/resolve for a participant;
- `messages`: create, list by conversation with pagination.

**Required port:**

- `DatabaseAccess` → `PostgreSQL.SQL`

**Rules:**

- Only this component may import/use Prisma Client.
- Business components depend on repository interfaces, not Prisma model types.
- Keep transaction boundaries inside `Storage` repository operations or expose an explicit transaction-capable repository contract if a business use case genuinely requires one.
- Use parameterized ORM operations; never concatenate user input into raw SQL.
- Add database indexes and uniqueness constraints for the access paths and invariants below.

### 2.4 Connector families and runtime mapping

| Connector family | Architectural participants | Runtime realization | Required semantics |
|---|---|---|---|
| `RESTConnector` | `WebClient` ↔ `ApplicationAPI` | Browser `fetch` ↔ Next.js Route Handlers | HTTP request/response; JSON DTOs; status code and response body. |
| `ProcedureCall` | `ApplicationAPI` ↔ business components; `PostManager` ↔ `FriendManager` | Typed in-process TypeScript function/method calls | Synchronous application-level call/return. No network hop. |
| `RepositoryAccess` | Each business component ↔ `Storage` | Injected TypeScript repository interface | Synchronous application-level repository contract; database I/O is awaited. |
| `DatabaseConnector` | `Storage` ↔ PostgreSQL | Prisma Client and PostgreSQL driver | SQL/database request-response, transactions, constraints. |

The fact that a database operation is asynchronous at the JavaScript runtime level does not turn the architectural connector into a message-broker/event connector. It remains a request/response repository interaction.

### 2.5 Mandatory component attachments

Implement and document these links:

1. `WebClient.HttpClient` ↔ `RESTConnector.client`; `ApplicationAPI.HttpRequests` ↔ `RESTConnector.server`.
2. `ApplicationAPI.UserOperations` ↔ `UserCall.caller`; `UserManager.UserServices` ↔ `UserCall.callee`.
3. `ApplicationAPI.PostOperations` ↔ `PostCall.caller`; `PostManager.PostServices` ↔ `PostCall.callee`.
4. `ApplicationAPI.FriendOperations` ↔ `FriendCall.caller`; `FriendManager.FriendServices` ↔ `FriendCall.callee`.
5. `ApplicationAPI.MessageOperations` ↔ `MessageCall.caller`; `MessageService.MessageServices` ↔ `MessageCall.callee`.
6. `PostManager.FriendLookup` ↔ `FriendLookupCall.caller`; `FriendManager.FriendLookup` ↔ `FriendLookupCall.callee`.
7. `UserManager.StorageAccess` ↔ `RepoUser.client`; `Storage.Repository` ↔ `RepoUser.provider`.
8. `PostManager.StorageAccess` ↔ `RepoPost.client`; `Storage.Repository` ↔ `RepoPost.provider`.
9. `FriendManager.StorageAccess` ↔ `RepoFriend.client`; `Storage.Repository` ↔ `RepoFriend.provider`.
10. `MessageService.StorageAccess` ↔ `RepoMessage.client`; `Storage.Repository` ↔ `RepoMessage.provider`.
11. `Storage.DatabaseAccess` ↔ `DatabaseConnector.client`; `PostgreSQL.SQL` ↔ `DatabaseConnector.database`.

Keep the same logical structure in the architecture document/ACME description. The exact syntax may be adjusted to the parser/version being used, but do not alter the topology without documenting the change.

---

## 3. Technical stack

Use this stack unless an existing repository already has a coherent, working equivalent that the project owners approve.

| Layer | Technology | Use |
|---|---|---|
| Web application | Next.js App Router | Pages, layouts, React UI, and HTTP Route Handlers. |
| UI | React + TypeScript | Browser interface and typed view components. |
| Styling | Tailwind CSS | Minimal responsive styling with utility classes. Do not add a second styling system or a large UI framework. |
| Runtime | Node.js LTS compatible with the selected Next.js release | Server-side execution. Record the required version in `.nvmrc` or `.node-version`. |
| Language | TypeScript with `strict: true` | Typed component contracts and implementation. |
| Package manager | pnpm | Reproducible dependency installation using `pnpm-lock.yaml`. |
| HTTP API | Next.js Route Handlers (`app/api/**/route.ts`) | REST interface implementing the `RESTConnector`. |
| Input validation | Zod | Runtime validation of external JSON, query parameters, and environment variables. |
| Relational database | PostgreSQL | Durable persistence and relational constraints. |
| ORM | Prisma | Used exclusively inside `Storage`. |
| Password hashing | Argon2id | One-way password hashing. |
| Unit/integration tests | Vitest | Business component and repository tests. |
| Browser tests | Playwright | Critical user journeys through the web UI. |
| Code quality | ESLint + Prettier | Consistent style and static checks. |

### Version policy

Stage 4 uses supported Prisma CLI/client/pg adapter **7.10.1**, pg **8.23.1**,
and `@node-rs/argon2` **2.2.2** for demo seed hashing. Use Prisma's versioned v7
documentation for this installed API; current generic documentation may describe
Prisma 8's different API. `prisma.config.ts` loads `.env` before generation;
copy `.env.example` before a clean install/generate. The supported client-js
generator outputs into ignored node_modules; do not commit generated code.
See `docs/architecture/storage.md` for actual commands and guarantees.

- Use mutually compatible stable releases at the time the repository is scaffolded.
- Pin dependency versions through `package.json` and commit `pnpm-lock.yaml`.
- Do not put unbounded `latest` dependency ranges in the final manifest.
- Do not invent version numbers in documentation. Read the actual installed versions from the lockfile/package manifest.
- The selected Node.js version must be supported by the selected Next.js version and recorded in the repository.

### Stack restrictions

- Do not add a second backend framework (Express, NestJS, Fastify) beside Next.js Route Handlers.
- Do not add a second ORM or database access library.
- Do not use localStorage as the authentication authority.
- Do not use JWT unless the project owners explicitly request it and the architecture is updated. The default is an opaque server-side session.
- Do not expose Prisma types or Prisma Client to React components or business modules.

---

## 4. Recommended repository structure

Create a structure close to the following. Adapt names only if the existing repository has a clear convention; preserve the component boundaries.

```text
mininet/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (social)/
│   │   ├── feed/page.tsx
│   │   ├── friends/page.tsx
│   │   ├── messages/page.tsx
│   │   ├── messages/[conversationId]/page.tsx
│   │   └── profile/page.tsx
│   ├── api/
│   │   ├── auth/register/route.ts
│   │   ├── auth/login/route.ts
│   │   ├── auth/logout/route.ts
│   │   ├── auth/session/route.ts
│   │   ├── users/search/route.ts
│   │   ├── profile/route.ts
│   │   ├── posts/route.ts
│   │   ├── posts/[postId]/route.ts
│   │   ├── feed/route.ts
│   │   ├── friends/route.ts
│   │   ├── friends/[friendId]/route.ts
│   │   ├── conversations/with/[otherUserId]/route.ts
│   │   ├── conversations/[conversationId]/messages/route.ts
│   │   └── conversations/with/[otherUserId]/messages/route.ts
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
│
├── src/
│   ├── components/
│   │   ├── application-api/
│   │   │   ├── application-api.ts
│   │   │   ├── ports.ts
│   │   │   ├── dto.ts
│   │   │   └── http-error-mapper.ts
│   │   ├── user-manager/
│   │   │   ├── user-manager.ts
│   │   │   ├── ports.ts
│   │   │   ├── schemas.ts
│   │   │   └── errors.ts
│   │   ├── post-manager/
│   │   │   ├── post-manager.ts
│   │   │   ├── ports.ts
│   │   │   ├── schemas.ts
│   │   │   └── errors.ts
│   │   ├── friend-manager/
│   │   │   ├── friend-manager.ts
│   │   │   ├── ports.ts
│   │   │   ├── schemas.ts
│   │   │   └── errors.ts
│   │   ├── message-service/
│   │   │   ├── message-service.ts
│   │   │   ├── ports.ts
│   │   │   ├── schemas.ts
│   │   │   └── errors.ts
│   │   └── storage/
│   │       ├── prisma-storage.ts
│   │       ├── repositories/
│   │       └── mappers/
│   │
│   ├── architecture/
│   │   ├── contracts/
│   │   │   ├── user.ts
│   │   │   ├── post.ts
│   │   │   ├── friendship.ts
│   │   │   ├── conversation.ts
│   │   │   └── message.ts
│   │   ├── ports/
│   │   │   ├── storage.port.ts
│   │   │   └── component-ports.ts
│   │   └── errors/
│   │       └── domain-error.ts
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   │   └── prisma-client.ts
│   │   ├── security/
│   │   │   ├── password-hasher.ts
│   │   │   └── session-token.ts
│   │   └── composition/
│   │       └── container.ts
│   │
│   └── ui/
│       ├── components/
│       ├── hooks/
│       └── lib/
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── docs/
│   ├── architecture/
│   │   ├── README.md
│   │   ├── mininet.acme
│   │   ├── validation.md
│   │   └── traceability.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── PROGRESS.md
│   ├── references/
│   └── demo.md
│
├── .env.example
├── .gitignore
├── .nvmrc
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── eslint.config.*
├── README.md
├── AGENTS.md
└── MiniNet-SKILL.md
```

### Structure rules

- `app/api/**` contains HTTP transport adapters only. Each route delegates to the `ApplicationAPI` facade.
- `src/components/**` contains the six logical server-side components.
- `src/architecture/**` contains shared types and interfaces. It must not import implementation details from components or infrastructure.
- `src/infrastructure/**` contains technical adapters such as Prisma Client, password hashing, token generation, and dependency composition.
- `src/ui/**` contains reusable browser UI elements. It must not import server-only modules.
- `prisma/**` is part of the `Storage` implementation boundary.
- `src/infrastructure/database/` is also part of Storage's implementation boundary, not permission for arbitrary infrastructure or business modules to import Prisma.
- Tests should reflect the component boundaries; avoid one enormous end-to-end-only test suite.
- It is acceptable to use fewer files for a small implementation, but the six component boundaries must remain explicit and discoverable.

---

## 5. Component interfaces and TypeScript contracts

Define interfaces before implementing components. The exact DTO fields may evolve, but the ownership and direction of dependencies must not.

### 5.1 Shared domain contracts

Use plain TypeScript types/interfaces independent of Prisma. Suggested baseline:

```ts
export type UserId = string;
export type PostId = string;
export type FriendshipId = string;
export type ConversationId = string;
export type MessageId = string;

export type PostKind = "TEXT" | "IMAGE" | "LINK";

export interface PublicUser {
  id: UserId;
  username: string;
  displayName: string;
  createdAt: Date;
}

export interface AuthenticatedUser extends PublicUser {
  // Only safe public identity fields. Never include passwordHash or session token.
}

export interface Post {
  id: PostId;
  authorId: UserId;
  kind: PostKind;
  text: string | null;
  url: string | null;
  createdAt: Date;
  updatedAt: Date;
  author?: PublicUser;
}

export interface Friendship {
  id: FriendshipId;
  userLowId: UserId;
  userHighId: UserId;
  createdAt: Date;
}

export interface Conversation {
  id: ConversationId;
  participantLowId: UserId;
  participantHighId: UserId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: MessageId;
  conversationId: ConversationId;
  senderId: UserId;
  content: string;
  createdAt: Date;
}
```

Do not return internal persistence records directly from API responses. Map them to explicit response DTOs.

### 5.2 Repository port

Create a `StoragePort` (or equivalently named interface) that is consumed by the business components and implemented by `Storage`. It may be composed of smaller repository interfaces. For example:

```ts
export interface StoragePort {
  users: UserRepository;
  sessions: SessionRepository;
  posts: PostRepository;
  friendships: FriendshipRepository;
  conversations: ConversationRepository;
  messages: MessageRepository;
}
```

Each repository method must express a real use case and return domain contracts, not Prisma-generated types. Do not expose a generic `findMany(where: any)` escape hatch to business components.

### 5.3 Dependency injection

Construct components in one composition root (`src/infrastructure/composition/container.ts`).

Conceptually:

```ts
const storage = new PrismaStorage(prismaClient);
const userManager = new UserManager(storage, passwordHasher, sessionTokenService);
const friendManager = new FriendManager(storage);
const postManager = new PostManager(storage, friendManager.friendLookup);
const messageService = new MessageService(storage);
const applicationApi = new ApplicationAPI({
  userManager,
  postManager,
  friendManager,
  messageService,
});
```

This wiring is the runtime realization of the C&C attachments. Avoid importing singleton implementations directly from business modules. Dependency injection should make unit tests able to supply fakes for required ports.

Stage 3 implements the actual factory-based `composeApplication(storage, factories)`
in `src/infrastructure/composition/container.ts`, with narrow storage slices and a
projected FriendLookup. The class example above is conceptual future wiring, not
existing business implementations. See `docs/architecture/contracts.md` for the
implemented interfaces, internal SessionGrant/cookie-adapter boundary, safe DTOs,
and explicit transaction/cursor guarantees awaiting persistence implementation.

### 5.4 Port separation is mandatory

- `PostManager` receives only the `FriendLookup` interface, not the whole `FriendManager` implementation.
- Each business component receives the storage contract, not Prisma.
- `ApplicationAPI` receives business service interfaces, not private implementation classes when an interface is practical.
- A component's exported public surface must correspond to its provided ports. Keep internal helpers private.

---

## 6. Data model and persistence rules

Implement the following relational model with Prisma and PostgreSQL. Names may be adapted to Prisma conventions, but preserve the relationships and constraints.

### 6.1 `User`

Suggested fields:

- `id` UUID primary key;
- `email` unique, normalized to lowercase and trimmed;
- `username` unique, normalized according to one documented case policy;
- `displayName`;
- `passwordHash`;
- `createdAt`, `updatedAt`.

Never expose `passwordHash` or email in public search results. The authenticated user's own profile may expose their email only if the UI needs it.

### 6.2 `Session`

Suggested fields:

- `id` UUID primary key;
- `userId` foreign key to `User`;
- `tokenHash` unique;
- `expiresAt`;
- `createdAt`.

Index `userId` and `expiresAt`. Store only a cryptographic hash of the raw session token. Revoke a session on logout. Expired sessions must be rejected even if the cleanup job has not deleted them.

### 6.3 `Post`

Suggested fields:

- `id` UUID primary key;
- `authorId` foreign key to `User`;
- `kind`: `TEXT`, `IMAGE`, or `LINK`;
- `text` nullable;
- `url` nullable;
- `createdAt`, `updatedAt`.

Validation rules:

- `TEXT`: non-empty `text`; `url` must be null.
- `IMAGE`: valid `http` or `https` URL in `url`; optional short caption in `text`.
- `LINK`: valid `http` or `https` URL in `url`; optional short description in `text`.
- Enforce lengths at the API boundary and in domain validation.
- Add indexes for `(authorId, createdAt)` and the feed query pattern.

The MVP stores references to images only. Do not create an upload endpoint or store binary files.

### 6.4 `Friendship`

Suggested fields:

- `id` UUID primary key, or a composite primary key;
- `userLowId` and `userHighId`, both foreign keys to `User`;
- `createdAt`.

Canonicalize the pair before persistence so `userLowId` is the lexicographically smaller ID and `userHighId` is the larger ID. Add a unique constraint on `(userLowId, userHighId)`. Reject equal IDs. A single row represents a mutual friendship; do not insert two directional rows.

### 6.5 `Conversation`

Suggested fields:

- `id` UUID primary key;
- `participantLowId`, `participantHighId`, foreign keys to `User`;
- `createdAt`, `updatedAt`.

Canonicalize participants in the same way as friendship pairs. Add a unique constraint on `(participantLowId, participantHighId)`. Reject a conversation with the same user on both sides.

### 6.6 `Message`

Suggested fields:

- `id` UUID primary key;
- `conversationId` foreign key to `Conversation`;
- `senderId` foreign key to `User`;
- `content`;
- `createdAt`.

Add an index on `(conversationId, createdAt, id)`. Before persistence, verify that `senderId` is one of the conversation participants.

### 6.7 Transactions and consistency

These repository guarantees are implemented in Stage 4, including native
parameterized ON CONFLICT pair writes, an atomic conversation/message transaction,
canonical UUID checks and immutable conversation pairs, scoped stable keyset
cursors, and safe domain error mapping. `pnpm test:integration` provisions its own
random Compose project/database, runs migrations and seed twice, tests repositories,
verifies actual database restart persistence, and cleans only its verified target.
Never point integration cleanup at the developer database or volume.

- Use a transaction for creating a conversation and its first message when needed.
- Use a transaction or atomic unique insert for friendship creation to handle concurrent duplicate requests safely.
- Let PostgreSQL uniqueness and foreign-key constraints be the final guard against duplicate/orphaned records.
- Do not implement referential integrity only in frontend code.
- Use migrations committed to version control. Use `prisma migrate dev` for local development and the appropriate deploy command for deployment. Do not rely on `prisma db push` as the project's migration history.

---

## 7. Authentication and security requirements

Security is part of the architecture, not an optional UI feature.

### 7.1 Session strategy

Use opaque, server-side sessions by default:

1. On successful login, generate a cryptographically random token with at least 256 bits of entropy.
2. Hash the raw token before persisting it in `Session.tokenHash`.
3. Store the raw token only in an HTTP-only cookie; never return it in JSON.
4. On each protected request, read the cookie and call `UserManager.validateSession(token)`.
5. Compare using a hash lookup and reject missing, expired, or revoked sessions.
6. On logout, revoke/delete the associated session and clear the cookie.

Cookie baseline:

- `HttpOnly: true`;
- `SameSite: Lax`;
- `Path: /`;
- `Secure: true` in production (localhost development may require it to be false);
- finite expiry/max-age (a seven-day lifetime is a reasonable MVP default; keep it in one configuration constant).

Do not put the session token in `localStorage`, `sessionStorage`, URLs, logs, or analytics.

### 7.2 Password handling

- Hash passwords using Argon2id through a maintained library.
- Never store plaintext passwords or reversible password encryption.
- Never log passwords or password hashes.
- Validate a reasonable password length on registration.
- Login failures must not disclose whether the email or password was incorrect.

### 7.3 Authorization

Every protected operation must derive the actor ID from a validated session.

- **Posts:** only the author may delete their post.
- **Feed:** return only posts matching the user's friend IDs.
- **Friendships:** reject self-add; only the authenticated user acts on their own relationship list.
- **Messages:** only one of the two participants may resolve a conversation or retrieve its messages; the sender must be a participant.
- **Profiles:** return public profile fields to other users; never return credential/session internals.

A route receiving `{ "userId": "..." }` must not use that field as the caller identity. Ignore it or reject it. Use the session-derived identity.

### 7.4 Input and output safety

- Validate every API body, query parameter, path parameter, and environment variable at runtime using Zod or equivalent schemas.
- Restrict external post URLs to `http:` and `https:` protocols.
- Do not render user-provided HTML. Render text as text using React's normal escaping.
- For external links opened in a new tab, use safe `rel` attributes.
- Use parameterized database operations through Prisma.
- Return generic server errors to clients; log diagnostic detail on the server without secrets.
- Avoid logging session cookies, passwords, authorization headers, or private message bodies.
- Use same-site cookies and validate request origin for state-changing cookie-authenticated requests where appropriate.

---

## 8. HTTP API contract

All API routes are under `/api`. Use JSON request/response bodies unless the status is `204 No Content`.

A stable success/error envelope is recommended:

```json
{
  "data": {},
  "error": null
}
```

```json
{
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid."
  }
}
```

Do not expose stack traces, SQL errors, Prisma errors, password hashes, or internal session tokens.

### 8.1 Required routes

The core routes below implement the five functions and their session/search support.
`GET/PATCH /api/profile` and `GET/DELETE /api/posts/:postId` are secondary routes
retained from the draft; expose them only when their supporting features are included.

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Create an account. |
| `POST` | `/api/auth/login` | Public | Authenticate and set the session cookie. |
| `POST` | `/api/auth/logout` | Session if present | Revoke session and clear cookie. |
| `GET` | `/api/auth/session` | Session | Return the current public user. |
| `GET` | `/api/users/search?q=...` | Session | Search users by username/display name for friend addition or starting a conversation. |
| `GET` | `/api/profile` | Session | Return the current user's profile. |
| `PATCH` | `/api/profile` | Session | Update allowed profile fields. |
| `POST` | `/api/posts` | Session | Create a text, image-reference, or link post. |
| `GET` | `/api/posts/:postId` | Session | Retrieve a post subject to visibility/authorization rules. |
| `DELETE` | `/api/posts/:postId` | Session | Delete the caller's own post. |
| `GET` | `/api/feed` | Session | Return the current user's friend feed. |
| `GET` | `/api/friends` | Session | List the caller's friends. |
| `POST` | `/api/friends` | Session | Add a friend; body contains `friendId`. |
| `DELETE` | `/api/friends/:friendId` | Session | Remove a friend. |
| `GET` | `/api/conversations?recipientId=...` | Session | Resolve the caller's pair; null if no conversation exists. |
| `POST` | `/api/messages` | Session | Send `{ recipientId, content }`; atomically create/reuse the caller's pair. |
| `GET` | `/api/conversations/:conversationId/messages` | Session | Retrieve messages after verifying conversation membership. |

### 8.2 API behavior

- Use `201 Created` when creating a user, post, friendship, conversation, or message.
- Use `200 OK` for successful reads/updates.
- Use `204 No Content` for successful logout and deletion where no response body is needed.
- Use `400 Bad Request` for malformed/invalid input.
- Use `401 Unauthorized` for missing, invalid, expired, or revoked sessions.
- Use `403 Forbidden` when the user is authenticated but not allowed to perform an operation.
- Use `404 Not Found` for missing resources; avoid revealing private resource existence when doing so would leak information.
- Use `409 Conflict` for duplicate account/relationship conflicts when appropriate.
- Use `500 Internal Server Error` only for unexpected failures.

Use cursor pagination for feed and message history. Set a default page size (for example 20) and a hard maximum (for example 50). Validate cursor and limit. Use a stable ordering that cannot skip/duplicate records when multiple items share the same timestamp.

### 8.3 API route implementation rule

A Route Handler should do only the following:

1. read HTTP input;
2. pass it to the relevant `ApplicationAPI` method;
3. translate the returned result into `NextResponse`/`Response`.

It must not call `prisma`, construct business objects, make authorization decisions independently, or duplicate domain validation.

---

## 9. User interface requirements

Keep the interface minimal, coherent, and demonstrable. Use accessible semantic HTML and responsive layouts.

### 9.1 Required pages

- `/register`: account creation form.
- `/login`: login form.
- `/feed`: current user's friend feed and create-post form.
- `/friends`: search users, add/remove friends, and display the current friend list.
- `/messages`: select a user/friend and open a conversation.
- `/messages/[conversationId]`: display messages and send a new one, or use an equally clear route design that preserves the same component/API flow.
- Optional supporting page `/profile`: display/edit the current user's basic public profile when included; it is not a prerequisite for the required functions.

### 9.2 UX behavior

- Show loading, empty, success, and error states.
- After login, navigate to the feed. After logout, navigate to login.
- Protect social pages by checking the session on the server; do not rely only on client-side redirects.
- Do not flash protected content before session verification.
- Make it obvious whether a post is text, image-reference, or link content.
- Display author and timestamp for each post.
- Show a useful empty state when the user has no friends or the feed is empty.
- A friendship should appear in both users' friend lists after the add operation.
- A message composer must be unavailable or disabled when there is no selected recipient/conversation.
- Keep form labels, keyboard navigation, focus styles, and error messages accessible.

### 9.3 Avoid unnecessary frontend complexity

- Do not add a global client state library unless a real need appears.
- Initially, browser feature reads and mutations use HTTP routes and the ApplicationAPI facade, with small client components for interactive data/forms. Server components may provide layout and protected-page checks through the application boundary and UserManager. Any later server-rendered feature reads must document their application-layer entry and connector mapping; never access Prisma/Storage directly or add server-to-self HTTP merely to imitate the diagram.
- Do not duplicate API/domain types in multiple places; import shared safe DTO types where appropriate.
- Never import server-only files, Prisma, Node crypto, or password/session internals into client bundles.

---

## 10. Error model and domain invariants

Use explicit domain errors rather than throwing arbitrary strings. Suggested error categories:

- `ValidationError`
- `AuthenticationError`
- `AuthorizationError`
- `NotFoundError`
- `ConflictError`
- `UnexpectedError`

The `ApplicationAPI` maps these to HTTP responses. The business modules must not import `NextResponse` or depend on HTTP status codes.

Core invariants to enforce in domain code and/or database constraints:

1. Email is unique after normalization.
2. Username is unique under the documented normalization policy.
3. A password is never persisted in plaintext.
4. A session is valid only if it exists, has not been revoked, and has not expired.
5. A friendship has two distinct users and one canonical pair record.
6. A conversation has two distinct participants and one canonical pair record.
7. A message sender belongs to the target conversation.
8. A post's `kind`, `text`, and `url` combination is valid.
9. A user can delete only their own post.
10. A feed query is restricted to the authenticated user's friend IDs.
11. A conversation can be read only by one of its participants.

---

## 11. Testing strategy

Tests are evidence that both behavior and architectural boundaries are respected. Do not rely only on a successful manual demo.

### 11.1 Unit tests

Write unit tests for each business component using fake implementations of required ports.

**UserManager**

- registration normalizes email/username;
- duplicate email/username is rejected;
- password is hashed and never returned;
- valid session resolves to the correct user;
- expired/revoked/unknown session is rejected.

**PostManager**

- valid text/image/link posts are created;
- invalid post-kind combinations are rejected;
- feed asks `FriendLookup` for the user's friends;
- feed query is restricted to those friend IDs and is ordered newest first;
- if post deletion is included, a user cannot delete another user's post.

**FriendManager**

- self-friendship is rejected;
- duplicate friendship is handled safely;
- relationship is mutual;
- removal removes the pair relationship;
- `getFriendIds` returns only the connected user IDs.

**MessageService**

- first message creates a conversation if needed;
- subsequent message reuses the same participant-pair conversation;
- only participants can retrieve a conversation/messages;
- sender must be one of the participants;
- messages are returned in stable order.

### 11.2 Integration tests

Use a dedicated PostgreSQL test database or an isolated database schema. Never run destructive integration tests against a developer's real database.

Test at minimum:

- registration + login + logout;
- persistence of sessions and revocation;
- creating a friendship and observing it from both users;
- creating posts and retrieving only friend posts in the feed;
- if post deletion is included, deleting as its author and rejecting deletion by another user;
- sending a message and retrieving it as either participant;
- rejecting retrieval by a third user.

### 11.3 End-to-end tests

Use Playwright for the main demonstration journey:

1. User A registers and logs in.
2. User A searches for User B and adds them as a friend.
3. User A publishes a post.
4. User B logs in and sees User A's post in the feed.
5. User B replies to User A through a private conversation.
6. User A opens the same conversation and reads the message.
7. User A removes User B as a friend and the friendship disappears from both sides.

Also test that unauthenticated visitors cannot access social pages or protected API operations.

### 11.4 Architecture boundary checks

Add at least one automated or documented check that:

- no file in `user-manager`, `post-manager`, `friend-manager`, or `message-service` imports `@prisma/client` or the Prisma client module;
- no browser/client module imports server-only infrastructure;
- `PostManager` depends on the `FriendLookup` interface, not the `FriendManager` concrete implementation;
- HTTP route handlers delegate through `ApplicationAPI`.

This can be implemented with ESLint import restrictions, dependency-cruiser, a simple repository check script, or a clearly documented manual audit. Prefer an automated check when it is straightforward.

The repository now provides `pnpm check:boundaries`, using the installed TypeScript
AST/module resolver and negative fixture tests. Run it with each relevant change.
It follows aliases, re-exports, literal dynamic imports, require/import types, and
transitive client dependencies (including type-only internal-contract barrels),
and rejects uninspected local source dependencies. This is an import policy, not
proof of actual route delegation or runtime authorization; retain behavioral tests.

---

## 12. Architecture-to-code traceability

Maintain `docs/architecture/traceability.md` with a table like this and update it whenever paths or operation names change.

| Requirement | Components | Main operation(s) | Expected code location |
|---|---|---|---|
| EF-01 | `ApplicationAPI`, `UserManager`, `Storage` | `register`, `authenticate`, `validateSession`, `logout` | `app/api/auth/**`, `src/components/application-api/**`, `src/components/user-manager/**`, `src/components/storage/**` |
| EF-02 | `ApplicationAPI`, `UserManager`, `PostManager`, `Storage` | `validateSession`, `createPost` | `app/api/posts/**`, `src/components/post-manager/**`, `src/components/storage/**` |
| EF-03 | `ApplicationAPI`, `UserManager`, `PostManager`, `FriendManager`, `Storage` | `validateSession`, `getFeed`, `getFriendIds` | `app/api/feed/**`, `src/components/post-manager/**`, `src/components/friend-manager/**`, `src/components/storage/**` |
| EF-04 | `ApplicationAPI`, `UserManager`, `MessageService`, `Storage` | `validateSession`, `sendMessage`, `getConversation`, `getMessages` | `app/api/conversations/**`, `src/components/message-service/**`, `src/components/storage/**` |
| EF-05 | `ApplicationAPI`, `UserManager`, `FriendManager`, `Storage` | `validateSession`, `searchUsers`, `addFriend`, `removeFriend`, `getFriends` | `app/api/users/search/**`, `app/api/friends/**`, `src/components/user-manager/**`, `src/components/friend-manager/**`, `src/components/storage/**` |

For each major operation, be able to show:

1. the requirement it satisfies;
2. the component that owns it;
3. the provided port through which it is called;
4. the required ports/connectors it uses;
5. the TypeScript implementation file;
6. the test proving the behavior.

The goal is not merely to have matching filenames. The dependency path and responsibility must also match.

---

## 13. Documentation and deliverables

Generate and maintain the following repository documentation.

### `README.md`

Must contain:

- project description and scope;
- architecture summary and link to `docs/architecture/README.md`;
- teacher/demo prerequisites (Docker with Compose and initial internet access) plus separate developer prerequisites (Node.js, pnpm, PostgreSQL);
- installation commands;
- environment setup;
- database migration and seed commands;
- development and production commands;
- test/lint/type-check commands;
- demo account information only if generated by the development seed (never use real credentials).

### `docs/architecture/README.md`

Must contain:

- the six core components and their responsibilities;
- `WebClient` and `PostgreSQL` as boundary/infrastructure elements;
- provided and required ports;
- four connector families and their semantics;
- a C&C diagram (Mermaid is acceptable if it renders clearly);
- the dependency direction and composition-root explanation;
- a statement that the architecture is a modular monolith, not microservices.

### `docs/architecture/mininet.acme`

Maintain an ACME representation of the same architecture:

- system declaration;
- components and ports;
- connectors and roles;
- all attachments listed in §2.5;
- descriptive properties for direction/operation semantics if supported by the chosen ACME syntax.

Do not invent unsupported ACME syntax. Check the grammar against the selected ACME reference/tool. If the file cannot be parser-validated, mark that limitation explicitly in documentation.

### `docs/architecture/traceability.md`

Maintain the requirement-to-component-to-code-to-test matrix from §12.

### `docs/demo.md`

Provide a short, repeatable 10–15 minute presentation script:

1. explain the five functional requirements;
2. show the C&C diagram and six core components;
3. explain one connector of each family;
4. demonstrate registration/login;
5. demonstrate publishing and friend feed;
6. demonstrate friend management and private messaging;
7. show one test or code path proving architecture-to-code traceability.

---

## 14. Local development and execution

Create `.env.example` with placeholders only. At minimum:

```dotenv
DATABASE_URL="postgresql://mininet:mininet@localhost:5432/mininet?schema=public"
NODE_ENV="development"
```

Do not commit a real `.env` file, passwords, API keys, or production secrets.

Provide scripts with equivalent functionality to:

```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "eslint .",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "db:generate": "prisma generate",
  "db:migrate": "prisma migrate dev",
  "db:deploy": "prisma migrate deploy",
  "db:seed": "prisma db seed"
}
```

Adjust command syntax for the actual installed versions and tooling. Verify every documented command exists and runs.

### Minimum local setup sequence

Document a clean setup sequence similar to:

```bash
pnpm install
cp .env.example .env
# Start PostgreSQL separately or with the documented Docker Compose service.
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Docker Compose is required for the teacher-facing reproduction path. Run the
Next.js application and PostgreSQL as two long-lived services; migration/seed
initialization may use a short-lived service. Wait for database readiness, apply
committed migrations before serving requests, provide repeatable local demo seeding,
and persist data across restarts. Target `docker compose up --build` with one
documented localhost URL, no external cloud account, and no manual Node/database
installation on the teacher's PC. Document initial internet/Docker requirements,
shutdown, and a separate destructive reset. A developer-only DB Compose service
may also be provided. Do not containerize each logical component independently.

---

## 15. Implementation order for an AI coding agent

`docs/IMPLEMENTATION_PLAN.md` is the authoritative ten-stage delivery plan. Keep
its stage overview synchronized with `docs/PROGRESS.md`; do not maintain a competing
phase sequence here. Complete each feature's UI, API, business behavior, persistence,
and relevant tests together after the foundation is ready.

| Stage | Scope | Completion target |
|---|---|---|
| 1 | Architecture consolidation, ACME, traceability, brief alignment | All representations agree; parser-validation status is explicit |
| 2 | Minimal Next.js scaffold, versions, tooling, developer DB service | Empty app starts, lints, type-checks, and builds |
| 3 | Shared domain contracts, required/provided ports, composition, import checks | Interfaces type-check and boundary enforcement is operational |
| 4 | Storage, schema/migrations, transactions, repositories, seed | Empty-database migrations and isolated integration tests pass |
| 5 | Authentication vertical slice including UI and logout | Browser registration/login/protected-page/logout works |
| 6 | Application/database Docker packaging, migration/seed initialization | Clean checkout starts through docker compose up --build |
| 7 | Friends vertical slice including search, FriendLookup, UI, tests | Mutual add/remove works from both accounts |
| 8 | Publishing and friends' feed vertical slice | Friend sees a post; unrelated user does not; required post kinds work |
| 9 | Private messaging vertical slice | Persisted two-user exchange with third-user denial |
| 10 | Full verification, real traceability, report, reproducible demo | Five requirements and architectural conformance demonstrated |

Do not defer all UI work to the end. Profile editing and post lookup/deletion are
secondary capabilities; include them only after required behavior or when needed
by a demonstrated flow. Update progress after meaningful changes and before
handover; report failed/unrun checks rather than marking an incomplete gate passed.

---

## 16. Required quality gates

Before declaring completion, run and report the real result of each applicable command:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Also verify:

- Prisma Client generation succeeds;
- migrations apply to an empty database;
- the seed script is repeatable or safely handles existing seed records;
- no secrets are committed;
- no route trusts a client-supplied actor ID;
- no business module imports Prisma;
- no client component imports server-only modules;
- every core component has tests for its principal behavior;
- the architecture documentation matches the actual dependency graph.

Do not report a command as passed unless it was actually executed and exited successfully. Distinguish checks not run from checks that failed.

---

## 17. Expected final response from the coding agent

At the end of code generation, provide a concise handover containing:

1. **What was built:** pages and functional requirements implemented.
2. **Architecture:** where the six components live and how the four connector families are realized.
3. **Stack:** actual installed framework/runtime/database/library versions taken from the repository.
4. **How to run:** exact setup, migration, seed, and startup commands.
5. **How to test:** exact lint, type-check, unit, integration, and E2E commands.
6. **Verification:** commands actually executed and their outcomes.
7. **Known limitations:** anything intentionally left out or not verified, especially ACME parser validation or unavailable external services.

Never claim that the prototype is fully functional if one or more core requirements are still stubbed, mocked, or untested.

---

## 18. Architectural decision summary

Use this table as the final quick reference when making implementation decisions.

| Decision | Required choice |
|---|---|
| Application style | Modular monolith, not microservices. |
| Architectural model | Components and Connectors (C&C). |
| Core components | `ApplicationAPI`, `UserManager`, `PostManager`, `FriendManager`, `MessageService`, `Storage`. |
| Boundary/infrastructure elements | `WebClient`, `PostgreSQL`. |
| External connector | REST/HTTP request-response. |
| Internal business connector | Synchronous procedure call. |
| Persistence connector | Synchronous repository abstraction. |
| Database connector | SQL through Prisma/PostgreSQL, isolated in Storage. |
| Web stack | Next.js App Router, React, TypeScript. |
| Persistence | PostgreSQL + Prisma inside Storage only. |
| Authentication | Opaque server-side sessions in HTTP-only cookies; Argon2id password hashes. |
| Friend model | One canonical database row represents a mutual friendship. |
| Feed | Posts from friends, newest first. |
| Messaging | Persisted private conversations between two users; no realtime requirement. |
| Media | External URL/reference only; no upload subsystem. |
| Tests | Vitest + PostgreSQL integration tests + Playwright E2E. |
| Primary success criterion | A demonstrable, tested correspondence from requirements to components, ports/connectors, code, and tests. |

**Final instruction:** optimize for architectural clarity, correctness, and demonstrability. A small implementation that rigorously follows this specification is preferable to a feature-rich application whose architecture exists only in documentation.
