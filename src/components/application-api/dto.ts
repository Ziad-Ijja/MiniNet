import type {
  Conversation,
  ConversationSummary,
  Message,
  Page,
  Post,
  PublicUser,
} from "@/architecture/contracts/domain";

export type {
  RegisterInput as RegisterRequestDto,
  Credentials as LoginRequestDto,
} from "@/architecture/contracts/auth-input";

export interface ApiResult<T> {
  readonly data: T | null;
  readonly error: { readonly code: string; readonly message: string } | null;
}

export interface PublicUserDto {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly createdAt: string;
}

export interface PostDto {
  readonly id: string;
  readonly author: PublicUserDto;
  readonly kind: "TEXT" | "IMAGE" | "LINK";
  readonly text: string | null;
  readonly url: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MessageDto {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
  readonly createdAt: string;
}

export interface ConversationDto {
  readonly id: string;
  readonly participantLowId: string;
  readonly participantHighId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ConversationSummaryDto {
  readonly id: string;
  readonly updatedAt: string;
  readonly otherParticipant: PublicUserDto;
  readonly lastMessage: MessageDto | null;
}

export interface PageDto<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
}

export function toPublicUserDto(user: PublicUser): PublicUserDto {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toPostDto(post: Post): PostDto {
  return {
    id: post.id,
    author: toPublicUserDto(post.author),
    kind: post.kind,
    text: post.text,
    url: post.url,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

export function toMessageDto(message: Message): MessageDto {
  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}

export function toConversationDto(conversation: Conversation): ConversationDto {
  return {
    id: conversation.id,
    participantLowId: conversation.participantLowId,
    participantHighId: conversation.participantHighId,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
  };
}

export function toConversationSummaryDto(
  summary: ConversationSummary,
): ConversationSummaryDto {
  return {
    id: summary.conversation.id,
    updatedAt: summary.conversation.updatedAt.toISOString(),
    otherParticipant: toPublicUserDto(summary.otherParticipant),
    lastMessage: summary.lastMessage ? toMessageDto(summary.lastMessage) : null,
  };
}

export function toPageDto<T, D>(
  page: Page<T>,
  map: (item: T) => D,
): PageDto<D> {
  return { items: page.items.map(map), nextCursor: page.nextCursor };
}
