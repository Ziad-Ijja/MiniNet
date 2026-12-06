import type {
  AuthenticatedActor,
  Conversation,
  ConversationId,
  ConversationSummary,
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
  Credentials,
  RegisterInput,
  SessionGrant,
} from "../contracts/internal";
import type {
  FriendStorage,
  MessageStorage,
  PostStorage,
  UserStorage,
} from "./storage.port";

export interface UserProfileServices {
  getProfile(actor: AuthenticatedActor): Promise<PublicUser>;
  updateProfile(
    actor: AuthenticatedActor,
    input: { displayName: string },
  ): Promise<PublicUser>;
}

export interface UserServices extends Partial<UserProfileServices> {
  register(input: RegisterInput): Promise<PublicUser>;
  authenticate(input: Credentials): Promise<SessionGrant>;
  // Invalid/expired/revoked sessions reject with AUTHENTICATION_ERROR.
  validateSession(rawToken: string | null): Promise<AuthenticatedActor>;
  logout(rawToken: string | null): Promise<void>;
  searchUsers(
    actor: AuthenticatedActor,
    query: string,
  ): Promise<readonly PublicUser[]>;
}

export interface PostLookupServices {
  getPost(actor: AuthenticatedActor, postId: PostId): Promise<Post>;
  deletePost(actor: AuthenticatedActor, postId: PostId): Promise<void>;
}

export interface PostServices extends Partial<PostLookupServices> {
  createPost(actor: AuthenticatedActor, input: PostContent): Promise<Post>;
  getFeed(actor: AuthenticatedActor, page: PageQuery): Promise<Page<Post>>;
}

export interface FriendLookup {
  getFriendIds(userId: UserId): Promise<readonly UserId[]>;
}

export interface FriendServices {
  addFriend(actor: AuthenticatedActor, friendId: UserId): Promise<void>;
  removeFriend(actor: AuthenticatedActor, friendId: UserId): Promise<void>;
  getFriends(actor: AuthenticatedActor): Promise<readonly PublicUser[]>;
}

export interface MessageServices {
  sendMessage(
    actor: AuthenticatedActor,
    recipientId: UserId,
    input: { content: string },
  ): Promise<Message>;
  getConversation(
    actor: AuthenticatedActor,
    otherUserId: UserId,
  ): Promise<Conversation | null>;
  getMessages(
    actor: AuthenticatedActor,
    conversationId: ConversationId,
    page: PageQuery,
  ): Promise<Page<Message>>;
  // The actor's own conversations only; there is no user-ID parameter.
  listConversations(
    actor: AuthenticatedActor,
    page: PageQuery,
  ): Promise<Page<ConversationSummary>>;
}

export interface UserManagerDependencies {
  readonly storage: UserStorage;
}

export interface PostManagerDependencies {
  readonly storage: PostStorage;
  readonly friendLookup: FriendLookup;
}

export interface FriendManagerDependencies {
  readonly storage: FriendStorage;
}

export interface MessageServiceDependencies {
  readonly storage: MessageStorage;
}

export interface FriendManagerPorts {
  readonly friendServices: FriendServices;
  readonly friendLookup: FriendLookup;
}

export interface ApplicationDependencies {
  readonly userOperations: UserServices;
  readonly postOperations: PostServices;
  readonly friendOperations: FriendServices;
  readonly messageOperations: MessageServices;
}
