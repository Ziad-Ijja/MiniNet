# Publications and the friends' feed

Stage 8 implements EF-02 and EF-03 in the existing component-and-connector design.
The assignment's page 1 requires short publications and a contacts' feed. The
500-character text/caption limit, 2048-character URL limit, reference-only media,
and friend-only interpretation are the team's documented MVP choices.

## Components and request paths

- `src/components/post-manager/post-manager.ts` implements PostServices, taking
  only PostStorage (`posts`) and FriendLookup (`getFriendIds`). It imports no
  FriendManager implementation, database, Next.js or HTTP types.
- `composePosts` in `src/infrastructure/composition/container.ts` wires the real
  UserManager, FriendManager and PostManager with Storage. Its wrapper passes
  only `getFriendIds` to PostManager. No MessageService placeholder is instantiated.
- `post-api.ts` extends the real friend/authentication facade with PostRequests.
  Each operation validates the current session through UserManager. Post creation
  derives the author from that actor; submitted author/caller fields are rejected.
- Thin routes delegate to `post-http.ts`. Browser HTTP uses RESTConnector;
  ApplicationAPI -> PostManager uses PostCall; PostManager -> FriendLookup uses
  FriendLookupCall; repository access uses RepoPost and RepoFriend; Storage ends
  at DatabaseConnector. Six components and the existing topology are unchanged.

## Operations and validation

| HTTP operation | Input/result |
|---|---|
| `POST /api/posts` | Strict `{ kind, text, url }`; 201 safe PostDto |
| `GET /api/feed?limit=20&cursor=...` | Optional bounded page; 200 PageDto of friends' posts |

TEXT requires trimmed text of 1–500 characters and null URL. IMAGE/LINK require
a trimmed absolute HTTP(S) URL of at most 2048 characters, with no embedded
credentials, whitespace or control characters. Their caption is optional (null
or up to 500 characters, blank normalized to null). Transport shape checks belong
to ApplicationAPI; content validation belongs to PostManager and precedes writes.
The pre-existing database constraints remain additional persistence protections.
No direct post lookup/deletion, uploads or server-side URL fetching is exposed.

Mutations preserve exact configured Origin/cross-site checks and bounded strict
UTF-8 JSON parsing. Extra query parameters, duplicate cursor/limit fields, bad
limits and spoofed caller fields are rejected. Responses are no-store and vary
by Cookie; public author mapping never contains email/hash/session data. Session
expiry/revocation and production Secure/HttpOnly cookie policy remain unchanged.

## Feed ordering and membership

Each page asks FriendLookup for current friend IDs. Own posts and unrelated users
are excluded. Storage performs bounded descending `(createdAt, id)` keyset queries
with limit+1 lookahead, default 20 and maximum 50. It validates the opaque cursor
against the normalized author-set scope and a matching anchor row. A changed
friend set invalidates old cursors even when the old anchor still exists; the
browser clears stale pages and offers Refresh feed. A fresh read after removal
cannot include that former friend's posts. Reads use friendship membership resolved
for the request, without a cross-component serializable snapshot guarantee.

## Web client

`app/feed/page.tsx` protects server rendering through ApplicationAPI.requireIdentity;
feature data and mutations use HTTP through `FeedPanel`. Login now lands on
`/feed`; `/account` and `/friends` remain accessible through navigation.
The composer supports all three kinds, preserves input on errors and confirms
publication. Own posts appear in friends' feeds, so publication does not insert
the author's own post into their feed. Feed entries show public author, timestamp,
safe React text, and image/link references. Images load directly in the browser
with no-referrer and a failure fallback; external links use noopener/noreferrer.
No cloud/image proxy or upload service is required.

The UI provides keyboard labels/focus, working/error/status feedback, useful empty
states, Refresh feed, and Load more. Refresh/reload obtains changes by other users;
realtime synchronization remains outside scope. Before hydration, submit is
disabled and its explicit POST fallback cannot leak publication text into a GET URL.

## Verification paths

- `tests/unit/posts.test.ts`: kind/URL/length rules, caller/guest/origin denial,
  bounded transport pages, safe DTOs and fresh narrow lookup per page.
- `tests/integration/posts.test.ts`: real all-kind persistence, author restriction,
  tied timestamp ordering across pages, scope invalidation after friend removal,
  unrelated/own-post isolation and revoked-session denial.
- `tests/e2e/posts.spec.ts`: A publishes text/image/link; friend B sees all three
  and paginates; unrelated C sees none. Covers plain-text rendering, safe external
  links, forged authors, old cursor denial after removal and mobile layout.
- `pnpm test:compose` includes those journeys in the actual production container,
  retaining migration/seed/recreation/persistence checks.

Actual outcomes and remaining limitations are recorded in
[PROGRESS.md](../PROGRESS.md) and [validation.md](validation.md).
