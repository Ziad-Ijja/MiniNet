import "server-only";

import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  Conversation,
  Message,
  Page,
  Post,
} from "@/architecture/contracts/domain";
import type { StoragePort } from "@/architecture/ports/storage.port";
import { DomainError } from "@/architecture/errors/domain-error";
import {
  canonicalPair,
  decodeCursor,
  encodeCursor,
  scopeHash,
  uuid,
} from "./cursor";

const publicUserSelect = {
  id: true,
  username: true,
  displayName: true,
  createdAt: true,
} satisfies Prisma.UserSelect;
const withAuthor = {
  author: { select: publicUserSelect },
} satisfies Prisma.PostInclude;
type PostRow = Prisma.PostGetPayload<{ include: typeof withAuthor }>;

function post(row: PostRow): Post {
  const common = {
    id: row.id,
    authorId: row.authorId,
    author: row.author,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.kind === "TEXT" && row.text !== null && row.url === null)
    return { ...common, kind: "TEXT", text: row.text, url: null };
  if ((row.kind === "IMAGE" || row.kind === "LINK") && row.url !== null)
    return { ...common, kind: row.kind, text: row.text, url: row.url };
  throw new DomainError("UNEXPECTED_ERROR");
}

// Adapter errors never escape the repository port with SQL, credentials, or
// Prisma metadata. Business components receive the shared domain error contract.
async function guarded<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof DomainError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") throw new DomainError("CONFLICT");
      if (error.code === "P2025") throw new DomainError("NOT_FOUND");
      if (
        [
          "P2000",
          "P2003",
          "P2004",
          "P2006",
          "P2007",
          "P2011",
          "P2012",
          "P2013",
          "P2023",
        ].includes(error.code)
      )
        throw new DomainError("VALIDATION_ERROR");
      // PostgreSQL driver-adapter constraint errors (including CHECK/trigger).
      const driver = error.meta?.driverAdapterError as
        { cause?: { originalCode?: string } } | undefined;
      const sqlState = driver?.cause?.originalCode ?? error.meta?.code;
      if (
        ["P2010", "P2039"].includes(error.code) &&
        typeof sqlState === "string" &&
        ["23514", "23503", "23502", "22P02"].includes(sqlState)
      )
        throw new DomainError("VALIDATION_ERROR");
    }
    throw new DomainError("UNEXPECTED_ERROR");
  }
}

function paged<T extends { id: string; createdAt: Date }, D>(
  rows: T[],
  limit: number,
  scope: string,
  map: (row: T) => D,
): Page<D> {
  const items = rows.slice(0, limit);
  return {
    items: items.map(map),
    nextCursor:
      rows.length > limit ? encodeCursor(items[items.length - 1], scope) : null,
  };
}

export class PrismaStorage implements StoragePort {
  constructor(private readonly client: PrismaClient) {}

  readonly users: StoragePort["users"] = {
    create: (input) =>
      guarded(() =>
        this.client.user.create({
          data: {
            ...input,
            email: input.email.trim().toLowerCase(),
            username: input.username.trim().toLowerCase(),
            displayName: input.displayName.trim(),
          },
          select: publicUserSelect,
        }),
      ),
    findByEmail: (email) =>
      guarded(() =>
        this.client.user.findUnique({
          where: { email: email.trim().toLowerCase() },
          select: { ...publicUserSelect, email: true, passwordHash: true },
        }),
      ),
    findByUsername: (username) =>
      guarded(() =>
        this.client.user.findUnique({
          where: { username: username.trim().toLowerCase() },
          select: publicUserSelect,
        }),
      ),
    findById: (userId) =>
      guarded(() =>
        this.client.user.findUnique({
          where: { id: uuid(userId) },
          select: publicUserSelect,
        }),
      ),
    searchPublic: (query, excludeUserId, limit) =>
      guarded(async () => {
        if (!Number.isInteger(limit) || limit < 1 || limit > 50)
          throw new DomainError("VALIDATION_ERROR");
        const term = query.trim();
        if (term.length === 0) return [];
        if (term.length > 80) throw new DomainError("VALIDATION_ERROR");
        return this.client.user.findMany({
          where: {
            id: { not: uuid(excludeUserId) },
            OR: [
              { username: { contains: term, mode: "insensitive" } },
              { displayName: { contains: term, mode: "insensitive" } },
            ],
          },
          orderBy: [{ username: "asc" }, { id: "asc" }],
          take: limit,
          select: publicUserSelect,
        });
      }),
    updateProfile: (userId, input) =>
      guarded(() =>
        this.client.user.update({
          where: { id: uuid(userId) },
          data: { displayName: input.displayName.trim() },
          select: publicUserSelect,
        }),
      ),
  };

  readonly sessions: StoragePort["sessions"] = {
    create: (input) =>
      guarded(() =>
        this.client.session.create({
          data: { ...input, userId: uuid(input.userId) },
        }),
      ),
    findByTokenHash: (tokenHash) =>
      guarded(async () => {
        const row = await this.client.session.findUnique({
          where: { tokenHash },
          include: { user: { select: publicUserSelect } },
        });
        if (!row) return null;
        const { user, ...session } = row;
        return { user, session };
      }),
    revoke: (tokenHash) =>
      guarded(async () => {
        await this.client.session.deleteMany({ where: { tokenHash } });
      }),
    deleteExpired: (now) =>
      guarded(
        async () =>
          (
            await this.client.session.deleteMany({
              where: { expiresAt: { lte: now } },
            })
          ).count,
      ),
  };

  readonly posts: StoragePort["posts"] = {
    create: (authorId, content) =>
      guarded(async () =>
        post(
          await this.client.post.create({
            data: { ...content, authorId: uuid(authorId) },
            include: withAuthor,
          }),
        ),
      ),
    findById: (postId) =>
      guarded(async () => {
        const row = await this.client.post.findUnique({
          where: { id: uuid(postId) },
          include: withAuthor,
        });
        return row ? post(row) : null;
      }),
    delete: (postId) =>
      guarded(async () => {
        await this.client.post.delete({ where: { id: uuid(postId) } });
      }),
    listByAuthorIds: (authorIds, page) =>
      guarded(async () => {
        const authors = [...new Set(authorIds.map(uuid))].sort();
        const scope = scopeHash("feed", authors);
        const cursor = decodeCursor(page, scope);
        if (cursor) {
          const anchor = await this.client.post.findFirst({
            where: {
              id: cursor.id,
              createdAt: cursor.createdAt,
              authorId: { in: authors },
            },
            select: { id: true },
          });
          if (!anchor) throw new DomainError("VALIDATION_ERROR");
        }
        const rows = await this.client.post.findMany({
          where: {
            authorId: { in: authors },
            ...(cursor
              ? {
                  OR: [
                    { createdAt: { lt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { lt: cursor.id } },
                  ],
                }
              : {}),
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: page.limit + 1,
          include: withAuthor,
        });
        return paged(rows, page.limit, scope, post);
      }),
  };

  readonly friendships: StoragePort["friendships"] = {
    createCanonicalPair: (userA, userB) =>
      guarded(async () => {
        const [userLowId, userHighId] = canonicalPair(userA, userB);
        // Native upsert waits for a concurrent insert instead of aborting a
        // transaction with a uniqueness exception.
        await this.client
          .$executeRaw`INSERT INTO friendships (user_low_id, user_high_id) VALUES (${userLowId}::uuid, ${userHighId}::uuid) ON CONFLICT (user_low_id, user_high_id) DO NOTHING`;
        return this.client.friendship.findUniqueOrThrow({
          where: { userLowId_userHighId: { userLowId, userHighId } },
        });
      }),
    removePair: (userA, userB) =>
      guarded(async () => {
        const [userLowId, userHighId] = canonicalPair(userA, userB);
        await this.client.friendship.deleteMany({
          where: { userLowId, userHighId },
        });
      }),
    listFriendIds: (userId) =>
      guarded(async () => {
        const id = uuid(userId);
        const rows = await this.client.friendship.findMany({
          where: { OR: [{ userLowId: id }, { userHighId: id }] },
        });
        return rows
          .map((row) => (row.userLowId === id ? row.userHighId : row.userLowId))
          .sort();
      }),
  };

  readonly conversations: StoragePort["conversations"] = {
    findByPair: (userA, userB) =>
      guarded(() => {
        const [participantLowId, participantHighId] = canonicalPair(
          userA,
          userB,
        );
        return this.client.conversation.findUnique({
          where: {
            participantLowId_participantHighId: {
              participantLowId,
              participantHighId,
            },
          },
        });
      }),
    findById: (conversationId) =>
      guarded(() =>
        this.client.conversation.findUnique({
          where: { id: uuid(conversationId) },
        }),
      ),
    createWithFirstMessage: (input) =>
      guarded(async () => {
        const [low, high] = canonicalPair(input.senderId, input.recipientId);
        return this.client.$transaction(async (tx) => {
          const rows = await tx.$queryRaw<
            Conversation[]
          >`INSERT INTO conversations (id, participant_low_id, participant_high_id, created_at, updated_at) VALUES (gen_random_uuid(), ${low}::uuid, ${high}::uuid, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (participant_low_id, participant_high_id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP RETURNING id, participant_low_id AS "participantLowId", participant_high_id AS "participantHighId", created_at AS "createdAt", updated_at AS "updatedAt"`;
          const conversation = rows[0];
          const message = await tx.message.create({
            data: {
              conversationId: conversation.id,
              senderId: uuid(input.senderId),
              content: input.content,
            },
          });
          return { conversation, message };
        });
      }),
    listForParticipant: (userId, page) =>
      guarded(async () => {
        const me = uuid(userId);
        const scope = scopeHash("inbox", [me]);
        const cursor = decodeCursor(page, scope);
        const mine = {
          OR: [{ participantLowId: me }, { participantHighId: me }],
        } satisfies Prisma.ConversationWhereInput;
        if (
          cursor &&
          !(await this.client.conversation.findFirst({
            where: { ...mine, id: cursor.id },
            select: { id: true },
          }))
        )
          throw new DomainError("VALIDATION_ERROR");
        const rows = await this.client.conversation.findMany({
          where: cursor
            ? {
                AND: [
                  mine,
                  {
                    OR: [
                      { updatedAt: { lt: cursor.createdAt } },
                      { updatedAt: cursor.createdAt, id: { lt: cursor.id } },
                    ],
                  },
                ],
              }
            : mine,
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          take: page.limit + 1,
          include: {
            participantLow: { select: publicUserSelect },
            participantHigh: { select: publicUserSelect },
            messages: {
              orderBy: [{ createdAt: "desc" }, { id: "desc" }],
              take: 1,
            },
          },
        });
        const items = rows.slice(0, page.limit);
        const last = items[items.length - 1];
        return {
          items: items.map(
            ({ participantLow, participantHigh, messages, ...conversation }) => ({
              conversation,
              otherParticipant:
                conversation.participantLowId === me
                  ? participantHigh
                  : participantLow,
              lastMessage: messages[0] ?? null,
            }),
          ),
          // The keyset field for the inbox is updatedAt (latest activity).
          nextCursor:
            rows.length > page.limit
              ? encodeCursor({ id: last.id, createdAt: last.updatedAt }, scope)
              : null,
        };
      }),
  };

  readonly messages: StoragePort["messages"] = {
    create: (input) =>
      guarded(() =>
        this.client.$transaction(async (tx) => {
          const message = await tx.message.create({
            data: {
              ...input,
              conversationId: uuid(input.conversationId),
              senderId: uuid(input.senderId),
            },
          });
          await tx.conversation.update({
            where: { id: message.conversationId },
            data: { updatedAt: new Date() },
          });
          return message;
        }),
      ),
    listByConversation: (conversationId, page) =>
      guarded(async () => {
        const id = uuid(conversationId);
        const scope = scopeHash("messages", [id]);
        const cursor = decodeCursor(page, scope);
        if (
          cursor &&
          !(await this.client.message.findFirst({
            where: {
              id: cursor.id,
              createdAt: cursor.createdAt,
              conversationId: id,
            },
            select: { id: true },
          }))
        )
          throw new DomainError("VALIDATION_ERROR");
        const rows = await this.client.message.findMany({
          where: {
            conversationId: id,
            ...(cursor
              ? {
                  OR: [
                    { createdAt: { gt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { gt: cursor.id } },
                  ],
                }
              : {}),
          },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          take: page.limit + 1,
        });
        return paged<Message, Message>(rows, page.limit, scope, (row) => row);
      }),
  };
}
