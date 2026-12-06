# Publications and the friends' feed

Stage 8 implements EF-02 and EF-03 in the existing component-and-connector design.
The assignment's page 1 requires short publications and a contacts' feed. The
500-character text/caption limit, 2048-character URL limit, reference-only media,
and feed membership are the team's documented MVP choices. Since 2026-12-06 the
feed shows current friends' posts plus the user's own posts (assignment page 1,
function 3, "consulter les publications de leurs contacts", is still met; unrelated
users stay excluded, so this is not a global feed).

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
| `GET /api/feed?limit=20&cursor=...` | Optional bounded page; 200 PageDto of friends' and own posts |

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

Each page asks FriendLookup for current friend IDs and adds the actor's own ID in
PostManager. Unrelated users are excluded. Storage performs bounded descending `(createdAt, id)` keyset queries
with limit+1 lookahead, default 20 and maximum 50. It validates the opaque cursor
against the normalized author-set scope and a matching anchor row. A changed
friend set invalidates old cursors even when the old anchor still exists; the
browser clears stale pages and offers Refresh feed. A fresh read after removal
cannot include that former friend's posts. Reads use friendship membership resolved
for the request, without a cross-component serializable snapshot guarantee.

## Web client

`app/feed/page.tsx` protects server rendering through ApplicationAPI.requireIdentity;
feature data and mutations use HTTP through `FeedPanel`. Login now lands on
`/feed`. `app/account/page.tsx` is the signed-in home: it uses the same identity
check and renders the same `FeedPanel` (composer and friends' feed), so the feed
appears there directly. All signed-in pages (`/account`, `/feed`, `/friends`,
`/messages`) share the WebClient layout `src/ui/components/app-shell.tsx`, which
contains the profile summary, navigation and logout. These are presentation
changes only; no component, port or connector changed.
The composer supports all three kinds, preserves input on errors and confirms
publication. A successful publication is prepended to the author's own feed and
also appears in friends' feeds. Feed entries show public author, timestamp,
safe React text, and image/link references. Images load directly in the browser
with no-referrer and a failure fallback; external links use noopener/noreferrer.
No cloud/image proxy or upload service is required.

The UI provides keyboard labels/focus, working/error/status feedback, useful empty
states, Refresh feed, and Load more. Refresh/reload obtains changes by other users;
realtime synchronization remains outside scope. Before hydration, submit is
disabled and its explicit POST fallback cannot leak publication text into a GET URL.

## Verification status

Automated unit, integration, and browser suites were removed on 2026-12-06 at the
user's request. Earlier successful check results are historical; the prototype
does not ship a test harness.
