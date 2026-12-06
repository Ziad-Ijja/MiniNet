# MiniNet - architecture-to-code traceability

This table links each required function to its main components and implementation.
The assignment focuses on architectural clarity, a minimal conforming prototype,
and traceability from architecture to code. Automated test suites are not part of
the delivered prototype by the team's explicit decision.

| Requirement | Main components and connectors | Demonstration code |
|---|---|---|
| Registration, login, logout | WebClient -> ApplicationAPI -> UserManager -> Storage | `app/api/auth/*/route.ts`, `src/components/application-api/authentication-api.ts`, `src/components/user-manager/user-manager.ts`, `src/components/storage/prisma-storage.ts` |
| Publish a short text, image, or link | WebClient -> ApplicationAPI -> PostManager -> Storage | `app/api/posts/route.ts`, `src/components/application-api/post-api.ts`, `src/components/post-manager/post-manager.ts`, `src/components/storage/prisma-storage.ts` |
| View friends' posts (feed also includes own posts) | PostManager -> FriendManager (`FriendLookup`) -> Storage | `app/api/feed/route.ts`, `src/components/post-manager/post-manager.ts`, `src/components/friend-manager/friend-manager.ts`, `src/ui/components/feed-panel.tsx` |
| Exchange private messages | WebClient -> ApplicationAPI -> MessageService -> Storage | `app/api/messages/route.ts`, `app/api/conversations/`, `src/components/message-service/message-service.ts` (incl. `listConversations`), `src/components/storage/prisma-storage.ts` (`conversations.listForParticipant`), `src/ui/components/messages-panel.tsx` |
| Add and remove friends | WebClient -> ApplicationAPI -> FriendManager -> Storage | `app/api/friends/route.ts`, `src/components/application-api/friend-api.ts`, `src/components/friend-manager/friend-manager.ts`, `src/components/storage/prisma-storage.ts` |

Every feature enters through ApplicationAPI. Business components use Storage
repository interfaces; only Storage depends on Prisma and PostgreSQL. PostManager
uses the narrow FriendLookup port and cannot access FriendManager's private
implementation.

The unit, integration, and browser suites and their tooling were removed on
2026-12-06 at the team's request. Test results recorded in earlier progress and
report entries are historical and do not mean the suites remain in the prototype.
