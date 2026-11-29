# Friend management vertical slice

Stage 7 implements EF-05 through the existing six-component architecture.
Browser reads/mutations use RESTConnector into ApplicationAPI; its facade validates
the session through UserCall, then delegates through FriendCall. FriendManager
uses RepoFriend and Storage's existing canonical friendship operations. Public
search follows UserCall -> UserManager -> RepoUser -> Storage. All persistence
terminates at the existing DatabaseConnector. No connector or component was added.

## Ownership and composition

- `src/components/friend-manager/friend-manager.ts` implements FriendServices and
  FriendLookup. It validates UUID targets, rejects self-friendship (including case
  variants), checks an added target exists, and scopes add/remove/list to the
  validated actor. Duplicate adds and absent-pair removals are idempotent.
- Storage atomically creates one canonical unordered pair, including concurrent
  reversed adds. The existing SQL constraints/migration are unchanged. Public
  friend summaries are explicitly whitelisted and sorted by username then ID.
  The small MVP resolves summaries through existing `users.findById` operations;
  a separate bulk repository operation is unnecessary at this stage.
- `src/components/application-api/friend-api.ts` extends the real authentication
  facade. Each protected operation validates the session anew. Mutation input is
  exactly `{ friendId: string }`; caller identity cannot be submitted as a field.
  FriendManager owns target validation; ApplicationAPI owns transport shape.
- `composeFriends` in `src/infrastructure/composition/container.ts` wires only real
  UserManager and FriendManager implementations. `auth-runtime.ts` now assembles
  the larger real `composePosts` subset as of Stage 8. Its existing export name remains compatible with authentication
  routes. `composeAuthentication` and full factory wiring remain available; no
  PostManager or MessageService placeholder is instantiated.
- FriendLookup exposes only `getFriendIds`. Its Stage 8 consumer is PostManager
  through FriendLookupCall, without a dependency from MessageService.

## HTTP and browser entry points

| Route | Behavior |
|---|---|
| `GET /api/users/search?q=<term>` | Public user summaries, excluding the actor; up to 20 matches |
| `GET /api/friends` | The validated actor's current friend summaries |
| `POST /api/friends` | Add the pair identified by `{ friendId }`; 204 |
| `DELETE /api/friends` | Remove that pair idempotently; 204 |

All routes are thin delegates to `friend-http.ts`. They return `no-store`, vary by
Cookie, and map errors without input, credentials, or database diagnostics. Search
requires exactly one `q`; other routes reject query parameters. Mutations require
exact configured Origin, reject cross-site metadata and reuse the existing bounded
JSON reader (16 KiB, JSON media type, strict UTF-8). Session cookie flags and
expiry/revocation rules are unchanged. Invalid/expired/revoked sessions cannot read
search/friends or mutate friendships. A missing add target returns 404; removing
an absent pair does not require target existence and remains idempotent.

UserManager trims search text, rejects more than 80 characters, returns no results
for blank text, and limits repository results to 20. Storage searches only public
username/display name, case insensitively, with stable ordering. Emails, password
hashes and session data are never search fields or response fields.

`app/friends/page.tsx` protects rendering through ApplicationAPI.requireIdentity;
it does not preload feature data from Storage. `FriendsPanel` loads search/list
data through HTTP and submits add/remove there. Refresh or page reload obtains
changes made by another account; realtime synchronization is outside the MVP.
The UI prevents overlapping local operations, disables submission before loading,
labels actions by username, focuses errors, announces updates and supports mobile
wrapping. The existing account landing links to `/friends`. Without JavaScript,
the page explains that managing friends requires JavaScript.

## Verification

- `tests/unit/friends.test.ts`: target/self validation, missing target, actor-scoped
  operations, narrow lookup, public mapping, forged callers, guest denial, strict
  query/origin handling and no-store responses.
- `tests/integration/friends.test.ts`: real canonical concurrent adds, mutual
  removal/idempotency, unrelated-pair isolation, missing/self targets, public search,
  session validation/revocation and forged caller denial.
- `tests/e2e/friends.spec.ts`: two separately authenticated browser contexts add,
  refresh and remove on both accounts; real HTTP denial and DTO checks; empty search
  and mobile overflow checks. Existing authentication journeys continue running.
- `pnpm test:compose` includes every browser journey against the production image
  and retains migration/seed/recreation/session acceptance. Actual execution status
  and limitations are recorded in [PROGRESS.md](../PROGRESS.md).
