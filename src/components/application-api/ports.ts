import type { AuthenticatedActor } from "@/architecture/contracts/domain";
import type { SessionGrant } from "@/architecture/contracts/internal";
import type {
  ConversationDto,
  ConversationSummaryDto,
  MessageDto,
  PageDto,
  PostDto,
  PublicUserDto,
} from "./dto";

// Internal HTTP-adapter/facade context. Target IDs never establish caller identity.
export interface RequestContext {
  readonly sessionToken: string | null;
}

export interface PageRequest {
  readonly cursor?: string;
  readonly limit?: number;
}

export interface AuthenticationRequests {
  register(input: unknown): Promise<PublicUserDto>;
  // Adapter serializes only grant.user and sets grant.rawToken as HttpOnly cookie.
  authenticate(input: unknown): Promise<SessionGrant>;
  logout(context: RequestContext): Promise<void>;
  // Shared entry for HTTP session reads and server-rendered protected-page checks.
  // Server pages enter here; never call Storage or database adapters directly.
  requireIdentity(context: RequestContext): Promise<AuthenticatedActor>;
  searchUsers(
    context: RequestContext,
    query: string,
  ): Promise<readonly PublicUserDto[]>;
}

export interface FriendRequests extends AuthenticationRequests {
  addFriend(context: RequestContext, input: unknown): Promise<void>;
  removeFriend(context: RequestContext, input: unknown): Promise<void>;
  getFriends(context: RequestContext): Promise<readonly PublicUserDto[]>;
}

export interface PostRequests extends FriendRequests {
  createPost(context: RequestContext, input: unknown): Promise<PostDto>;
  getFeed(
    context: RequestContext,
    page: PageRequest,
  ): Promise<PageDto<PostDto>>;
}

export interface HttpRequests extends PostRequests {
  sendMessage(
    context: RequestContext,
    recipientId: string,
    input: unknown,
  ): Promise<MessageDto>;
  getConversation(
    context: RequestContext,
    otherUserId: string,
  ): Promise<ConversationDto | null>;
  getMessages(
    context: RequestContext,
    conversationId: string,
    page: PageRequest,
  ): Promise<PageDto<MessageDto>>;
  listConversations(
    context: RequestContext,
    page: PageRequest,
  ): Promise<PageDto<ConversationSummaryDto>>;
}
