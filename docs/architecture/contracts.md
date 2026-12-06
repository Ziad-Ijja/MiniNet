# Stage 3: executable contracts and dependency boundaries

Status: Stage 3 established these contracts and checks. Stage 4 implemented
Storage; Stage 5 adds the real authentication slice described in
[authentication.md](authentication.md). Stage 7's FriendRequests facade and
FriendManager implementation are described in [friends.md](friends.md). Stage 8's
PostRequests/PostManager and narrow FriendLookup feed are described in
[posts-feed.md](posts-feed.md). Stage 9 implements MessageServices and the complete
HttpRequests facade; see [messages.md](messages.md).

## Provided and required ports

| Architectural element | Implemented contract |
|---|---|
| Shared public entities, post variants, pages, actor identity | `src/architecture/contracts/domain.ts` |
| Internal credential/account/session records and issuance result | `src/architecture/contracts/internal.ts` |
| Domain error categories | `src/architecture/errors/domain-error.ts` |
| UserServices, PostServices, FriendServices, FriendLookup, MessageServices | `src/architecture/ports/component-ports.ts` |
| Domain repositories and StoragePort | `src/architecture/ports/storage.port.ts` |
| ApplicationAPI HttpRequests facade entry and request context | `src/components/application-api/ports.ts` |
| Safe JSON response shapes and explicit mappers | `src/components/application-api/dto.ts` |
| Domain error to sanitized HTTP result | `src/components/application-api/http-error-mapper.ts` |
| Bounded page transport normalization | `src/components/application-api/pagination.ts` |
| Factory-based assembly | `src/infrastructure/composition/container.ts` |

The shared contract layer imports only other shared contracts, uses plain
TypeScript types, and contains no Next.js, Prisma, SQL, or framework response types.
The six core components, nineteen architectural ports, four connector families,
eleven instances, and twenty-two attachments remain unchanged from the ACME model.
Component interfaces group operation signatures; they do not create extra components.

UserProfileServices and PostLookupServices are secondary capabilities exposed
optionally through their main service interfaces. Core function implementations
do not need to implement optional profile editing or direct post lookup/deletion.
UserServices still requires logout and user search to support the agreed journeys.

## Identity and HTTP boundary

`RequestContext` contains a session token read by a server-side HTTP/cookie adapter,
not a caller-supplied actor ID. The authentication facade calls
`UserServices.validateSession` before invoking a protected operation and passes its
`AuthenticatedActor` result. Target friend/recipient/post/conversation IDs identify
resources; they never establish caller identity. TypeScript shapes are not runtime
security. Stage 5 implements session
validation; friend and feed membership rules belong to their implemented business
components. MessageService authorizes conversation membership before history reads;
message writes target only the validated actor/recipient pair.

`HttpRequests` names the internal facade side of the architectural HTTP boundary;
it is not a JSON wire schema. In particular, `authenticate` returns an internal
`SessionGrant` so the adapter can set `rawToken` in an HTTP-only cookie. Only its
public user DTO belongs in a JSON response. Raw tokens, hashes, account email,
and persistence records are excluded by explicit response mappers. Public
password-input shapes live in `contracts/auth-input.ts` and are safe DTO
type exports. Stored account/session and issuance contracts remain server-only.

Server-rendered protected-page checks enter through `requireIdentity(context)`
on this facade contract. They do not call UserManager, Storage, or Prisma directly.
Stage 5 implements this entry for the dynamic `/account` page; Stage 7 reuses it
for `/friends`; Stage 8 does the same for `/feed`. The public home page `/`
(`app/page.tsx`) calls the same entry optionally: signed-in users are redirected
to their home feed `/account`, and guests see a locked preview (static sample
posts, blurred, plus links to `/login` and `/register`). No feed data is loaded for guests. Feature reads/mutations use
HTTP. It resolves identity
on every server request and redirects unauthenticated visitors before rendering.

The authentication transport adapter validates incoming JSON/query shapes and delegates
to the facade; domain validation stays with the owning business component. The
current HTTP error mapper returns a plain `{ status, body }` result, leaving
NextResponse/Response construction to the transport adapter. Known error codes map
to 400/401/403/404/409/500; unknown errors receive a generic 500 without stack,
database diagnostics, or credentials. Resource-existence privacy must be implemented
by the domain operation choosing a suitable error before mapping.

## Storage and pagination semantics

StoragePort provides named user/session/post/friendship/conversation/message
repositories with domain parameters, never generic `where`/ORM query objects.
Business components receive only the repository areas they need. PostManager's
friend dependency is only `getFriendIds`, supplied separately from its post storage.

`ConversationRepository.createWithFirstMessage` declares an atomic operation:
resolve or create the canonical unique participant pair and insert the message in
one transaction. Failed insertion must not leave a newly created empty conversation.
Friendship pair creation must also withstand concurrent duplicate requests. These
are repository guarantees now implemented and integration-tested by
[Stage 4 Storage](storage.md), not behavior supplied by TypeScript interfaces.
DatabaseAccess/SQL remains inside that private Storage implementation; composition accepts an already constructed StoragePort
and does not invent a generic SQL API for business modules.

PageQuery and Page carry an opaque cursor; ApplicationAPI currently checks its
bounded string shape and page size (default 20, maximum 50). This does not validate
the encoded cursor, ordering, or dataset membership. The persistence implementation
must reject malformed/invalid cursors and use stable `(createdAt, id)` ordering,
newest first for feed and oldest first within message pages. Cursor encoding and
database query semantics are now implemented by Storage and tested against real
PostgreSQL. They do not supply business identity or conversation read authorization.

## Composition behavior

`composeApplication(storage, factories)` constructs service interfaces by passing
narrow storage views to each factory. It projects a fresh FriendLookup object
containing only `getFriendIds` into the PostManager factory, then passes the four
provided business interfaces to the ApplicationAPI factory. Calls preserve the
provider's receiver and result/error semantics.

`composeAuthentication(storage, factories)` is the narrow Stage 5 assembly for
AuthenticationRequests, a subset of HttpRequests. It wires only real UserManager
and the authentication facade; it does not fabricate Post/Friend/Message services.
The production auth runtime captures injected technical UserSecurity helpers and
a clock at its factory. These implement hashing/randomness without business Node
imports and do not add architectural ports or change the ACME topology. Runtime
services are module scoped; only the development database client/pool is globally
cached for HMR. Test-only fakes prove wiring and throw on unexpected calls.

## Automated boundary checks

Stage 8 introduced `composePosts`, which assembles real UserManager,
FriendManager and PostManager and returns PostRequests (auth/friends/posts only).
It projects only `getFriendIds` into PostManager and only `posts` from Storage.
Earlier subset factories remain useful for tests; no MessageService stub is wired.
Stage 9 runtime uses full `composeApplication` with all real services and
`createApplicationApi`; MessageService receives only users/conversations/messages.
PostRequests.createPost accepts unknown transport input and returns a safe PostDto;
getFeed normalizes bounded PageRequest before calling PostServices. See
[posts-feed.md](posts-feed.md) for runtime validation and connector mapping.

Run `pnpm check:boundaries`. `scripts/check-boundaries.mjs` uses the installed
TypeScript compiler AST and module resolver to inspect source in `app/`, `src/`,
and `prisma/` if present, using tsconfig aliases. It checks static/type imports,
re-exports, import-equals, import types, literal dynamic imports, and require calls.
Computed imports/require names are rejected instead of silently omitted. Existing
relative CSS imports are recognized as assets rather than unresolved code modules.

Rules enforce:

- Shared contracts cannot import implementations, infrastructure, or external
  framework/database libraries.
- Business components can import their own internals and shared contracts, not
  another component's private implementation or Next.js/React/Node/database APIs.
- Zod alone is permitted as a neutral runtime validator in business modules;
  shared architecture contracts still reject external dependencies. This narrow
  allowance does not permit Node, Next, Prisma, infrastructure, or private imports.
- Database libraries and database adapters belong to Storage; only composition
  may assemble those implementations with other components.
- Other components' internals cannot be reached through convenience barrels/helpers.
- Pages and route entry files can import ApplicationAPI/composition, not business
  or database implementations directly.
- Browser roots (`use client` and reusable `src/ui/` modules) are traversed through
  runtime and type-only barrels to reject server infrastructure, internal account/
  session/port contracts, server component implementations, server-only markers,
  and qualified or bare Node builtins. Safe public DTO type imports are allowed.
- Resolved project-local code dependencies outside the inspected graph are
  rejected, including root helpers that might otherwise hide a transitive leak.

The check is a source dependency policy, not a security sandbox, whole-program
proof, or proof that every route actually delegates. It does not analyze eval,
custom loaders, arbitrary package internals, or semantic authorization decisions.
External dependency behavior and route/domain behavior are visible in the source
and architecture mapping. Automated test suites were removed on 2026-12-06 at the
user's request. The static dependency-policy checker remains available as
`pnpm check:boundaries` because it directly documents the component separation.
