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
import type { HttpRequests } from "@/components/application-api/ports";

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
