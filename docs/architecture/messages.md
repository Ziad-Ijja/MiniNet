# Private messaging vertical slice

Stage 9 implements EF-04 through MessageCall and RepoMessage. The unchanged six
components, ports/connectors and ACME topology remain the architecture baseline.
MessageService has only users/conversations/messages repositories; it never calls
FriendLookup or FriendManager. Existing conversations survive friendship removal.

## Ownership and API

`src/components/message-service/message-service.ts` validates distinct UUID
recipients, trims nonblank content to at most 2,000 characters, and verifies the
recipient exists. Writes always use the validated actor's ID and recipient pair.
Storage's existing `createWithFirstMessage` transaction resolves one canonical
conversation and persists its message atomically, including concurrent first sends.
No user-supplied sender/conversation field can choose the write destination.

History lookup first loads the conversation, then checks the actor belongs to its
immutable two-user pair. Missing/private conversations both produce 403. Storage
validates the conversation-scoped keyset after membership authorization. History
is oldest `(createdAt, id)` first, default 20 and maximum 50 per page.

| Route | Behavior |
|---|---|
| `POST /api/messages` | Exactly `{ recipientId, content }`; returns safe MessageDto, 201 |
| `GET /api/conversations?recipientId=...` | Resolve only the caller's pair; null before the first message |
| `GET /api/conversations/:conversationId/messages` | Participant-only history; optional bounded limit/cursor |

These routes delegate to `message-http.ts` and `message-api.ts` inside
ApplicationAPI. The facade validates sessions afresh and maps explicit safe DTOs.
The HTTP adapter keeps no-store/Vary Cookie, strict query/body shapes, the existing
16 KiB JSON reader and exact Origin/cross-site checks on sends. Sender/actor and
conversation overrides are rejected. The history URL accepts GET only: posting
to a guessed conversation URL returns 405; the supported send route can only
create/use the caller's pair. Public search uses UserManager independently.

`composeApplication` now wires every real service. The narrow FriendLookup
projection remains exclusive to PostManager. No schema migration, new component,
connector or shared service operation was needed.

## Browser interaction

`app/messages/page.tsx` enters ApplicationAPI.requireIdentity before rendering.
`MessagesPanel` uses HTTP for recipient search, pair resolution, history and sends.
Search does not expose private account fields. Pick the same recipient after a
page reload to reopen the persisted conversation; recipient selection is local UI
state. Empty history invites the first message. History paginates forward from
oldest to newest; refresh reloads the first page and load-more reaches later pages.
When later pages remain, a successful send announces that load-more reaches it.
There is no realtime polling or automatic friendship restriction.

User content is rendered as text, with wrapping, labels, focused error feedback
and announced status. Account/feed navigation links to Messages. The existing
rose/navy visual system and mobile layout remain in place.

## Verification status

Automated unit, integration, and browser suites were removed on 2026-12-06 at the
user's request. Earlier successful check results are historical; the prototype
does not ship a test harness.
