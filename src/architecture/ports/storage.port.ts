import type {
  Conversation,
  ConversationId,
  ConversationSummary,
  Friendship,
  Message,
  Page,
  PageQuery,
  Post,
  PostContent,
  PostId,
  PublicUser,
  UserId,
} from "../contracts/domain";
import type {
  AccountRecord,
  ResolvedSession,
  SessionRecord,
} from "../contracts/internal";

export interface UserRepository {
  create(input: {
    email: string;
    username: string;
    displayName: string;
    passwordHash: string;
  }): Promise<PublicUser>;
  findByEmail(email: string): Promise<AccountRecord | null>;
  findByUsername(username: string): Promise<PublicUser | null>;
  findById(userId: UserId): Promise<PublicUser | null>;
  searchPublic(
    query: string,
    excludeUserId: UserId,
    limit: number,
  ): Promise<readonly PublicUser[]>;
  updateProfile(
    userId: UserId,
    input: { displayName: string },
  ): Promise<PublicUser>;
}

export interface SessionRepository {
  create(input: {
    userId: UserId;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<SessionRecord>;
  findByTokenHash(tokenHash: string): Promise<ResolvedSession | null>;
  revoke(tokenHash: string): Promise<void>;
  deleteExpired(now: Date): Promise<number>;
}

export interface PostRepository {
  create(authorId: UserId, content: PostContent): Promise<Post>;
  findById(postId: PostId): Promise<Post | null>;
  delete(postId: PostId): Promise<void>;
  // Newest first, bounded stable (createdAt, id) cursor query.
  listByAuthorIds(
    authorIds: readonly UserId[],
    page: PageQuery,
  ): Promise<Page<Post>>;
}

export interface FriendshipRepository {
  // Atomic create-if-absent for an unordered pair; reject equal IDs and enforce
  // canonical ordering/uniqueness in Storage/database, including concurrent calls.
  createCanonicalPair(userA: UserId, userB: UserId): Promise<Friendship>;
  removePair(userA: UserId, userB: UserId): Promise<void>;
  listFriendIds(userId: UserId): Promise<readonly UserId[]>;
}

export interface ConversationRepository {
  findByPair(userA: UserId, userB: UserId): Promise<Conversation | null>;
  findById(conversationId: ConversationId): Promise<Conversation | null>;
  // One atomic transaction: resolve/create canonical unique pair and insert its
  // first/next message. A failed message insert must leave no new empty conversation.
  // MessageService must validate identity/authorization/content before calling.
  createWithFirstMessage(input: {
    senderId: UserId;
    recipientId: UserId;
    content: string;
  }): Promise<{
    readonly conversation: Conversation;
    readonly message: Message;
  }>;
  // Only conversations where userId is a participant, most recent activity first,
  // stable (updatedAt, id) keyset ordering with a participant-scoped cursor.
  listForParticipant(
    userId: UserId,
    page: PageQuery,
  ): Promise<Page<ConversationSummary>>;
}

export interface MessageRepository {
  create(input: {
    conversationId: ConversationId;
    senderId: UserId;
    content: string;
  }): Promise<Message>;
  // Oldest first within each returned page, stable (createdAt, id) ordering.
  listByConversation(
    conversationId: ConversationId,
    page: PageQuery,
  ): Promise<Page<Message>>;
}

export interface StoragePort {
  readonly users: UserRepository;
  readonly sessions: SessionRepository;
  readonly posts: PostRepository;
  readonly friendships: FriendshipRepository;
  readonly conversations: ConversationRepository;
  readonly messages: MessageRepository;
}

export type UserStorage = Pick<StoragePort, "users" | "sessions">;
export type PostStorage = Pick<StoragePort, "posts">;
export type FriendStorage = Pick<StoragePort, "users" | "friendships">;
export type MessageStorage = Pick<
  StoragePort,
  "users" | "conversations" | "messages"
>;
