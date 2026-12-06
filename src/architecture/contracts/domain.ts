export type UserId = string;
export type PostId = string;
export type ConversationId = string;
export type MessageId = string;

export interface PublicUser {
  readonly id: UserId;
  readonly username: string;
  readonly displayName: string;
  readonly createdAt: Date;
}

// Only UserManager's validated-session flow may supply this identity to protected
// operations. The shape is not a runtime authorization or cryptographic guarantee.
export interface AuthenticatedActor {
  readonly user: PublicUser;
}

export type PostContent =
  | { readonly kind: "TEXT"; readonly text: string; readonly url: null }
  | {
      readonly kind: "IMAGE" | "LINK";
      readonly text: string | null;
      readonly url: string;
    };

export type Post = PostContent & {
  readonly id: PostId;
  readonly authorId: UserId;
  readonly author: PublicUser;
  readonly createdAt: Date;
  readonly updatedAt: Date;
};

export interface Friendship {
  readonly userLowId: UserId;
  readonly userHighId: UserId;
  readonly createdAt: Date;
}

export interface Conversation {
  readonly id: ConversationId;
  readonly participantLowId: UserId;
  readonly participantHighId: UserId;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface Message {
  readonly id: MessageId;
  readonly conversationId: ConversationId;
  readonly senderId: UserId;
  readonly content: string;
  readonly createdAt: Date;
}

// One entry of a participant's conversation list, seen from that participant.
export interface ConversationSummary {
  readonly conversation: Conversation;
  readonly otherParticipant: PublicUser;
  readonly lastMessage: Message | null;
}

// Opaque to callers. The persistence implementation must validate it and use
// stable (createdAt, id) ordering, never offsets or arbitrary ORM query objects.
export interface PageQuery {
  readonly cursor: string | null;
  readonly limit: number;
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
}
