import type {
  ApplicationDependencies,
  FriendManagerDependencies,
  FriendManagerPorts,
  MessageServiceDependencies,
  MessageServices,
  PostManagerDependencies,
  PostServices,
  UserManagerDependencies,
  UserServices,
} from "@/architecture/ports/component-ports";
import type { StoragePort } from "@/architecture/ports/storage.port";
import type {
  AuthenticationRequests,
  HttpRequests,
  FriendRequests,
  PostRequests,
} from "@/components/application-api/ports";
import type { UserStorage } from "@/architecture/ports/storage.port";
import type { FriendStorage } from "@/architecture/ports/storage.port";

export function composePosts(
  storage: Pick<StoragePort, "users" | "sessions" | "friendships" | "posts">,
  factories: {
    userManager: ComponentFactories["userManager"];
    friendManager: ComponentFactories["friendManager"];
    postManager: ComponentFactories["postManager"];
    postApi: (
      users: UserServices,
      friends: FriendManagerPorts["friendServices"],
      posts: PostServices,
    ) => PostRequests;
  },
) {
  const users = factories.userManager({
    storage: { users: storage.users, sessions: storage.sessions },
  });
  const friends = factories.friendManager({
    storage: { users: storage.users, friendships: storage.friendships },
  });
  const posts = factories.postManager({
    storage: { posts: storage.posts },
    friendLookup: {
      getFriendIds: (id) => friends.friendLookup.getFriendIds(id),
    },
  });
  return factories.postApi(users, friends.friendServices, posts);
}

export function composeFriends(
  storage: UserStorage & FriendStorage,
  factories: {
    userManager: AuthenticationFactories["userManager"];
    friendManager: (
      dependencies: FriendManagerDependencies,
    ) => FriendManagerPorts;
    friendApi: (
      users: UserServices,
      friends: FriendManagerPorts["friendServices"],
    ) => FriendRequests;
  },
) {
  const users = factories.userManager({
    storage: { users: storage.users, sessions: storage.sessions },
  });
  const friends = factories.friendManager({
    storage: { users: storage.users, friendships: storage.friendships },
  });
  return factories.friendApi(users, friends.friendServices);
}

export interface AuthenticationFactories {
  readonly userManager: (dependencies: UserManagerDependencies) => UserServices;
  readonly authenticationApi: (
    userOperations: UserServices,
  ) => AuthenticationRequests;
}

// Stage 5 realizes only the authentication portion of the same architecture;
// other component factories are not fabricated until their implementation stages.
export function composeAuthentication(
  storage: UserStorage,
  factories: AuthenticationFactories,
) {
  return factories.authenticationApi(
    factories.userManager({
      storage: { users: storage.users, sessions: storage.sessions },
    }),
  );
}

export interface ComponentFactories {
  readonly userManager: (dependencies: UserManagerDependencies) => UserServices;
  readonly friendManager: (
    dependencies: FriendManagerDependencies,
  ) => FriendManagerPorts;
  readonly postManager: (dependencies: PostManagerDependencies) => PostServices;
  readonly messageService: (
    dependencies: MessageServiceDependencies,
  ) => MessageServices;
  readonly applicationApi: (
    dependencies: ApplicationDependencies,
  ) => HttpRequests;
}

// This is executable dependency wiring, not a default application or stub. Later
// stages must supply real Storage/services/factories before any route can use it.
export function composeApplication(
  storage: StoragePort,
  factories: ComponentFactories,
) {
  const userOperations = factories.userManager({
    storage: { users: storage.users, sessions: storage.sessions },
  });
  const friends = factories.friendManager({
    storage: { users: storage.users, friendships: storage.friendships },
  });
  const postOperations = factories.postManager({
    storage: { posts: storage.posts },
    friendLookup: {
      getFriendIds: (userId) => friends.friendLookup.getFriendIds(userId),
    },
  });
  const messageOperations = factories.messageService({
    storage: {
      users: storage.users,
      conversations: storage.conversations,
      messages: storage.messages,
    },
  });
  return factories.applicationApi({
    userOperations,
    postOperations,
    friendOperations: friends.friendServices,
    messageOperations,
  });
}
