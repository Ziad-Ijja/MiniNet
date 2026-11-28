import { describe, expect, it, vi } from "vitest";
import type {
  FriendManagerPorts,
  MessageServices,
  PostManagerDependencies,
  PostServices,
  UserServices,
} from "@/architecture/ports/component-ports";
import type { StoragePort } from "@/architecture/ports/storage.port";
import type { HttpRequests } from "@/components/application-api/ports";
import { composeApplication } from "@/infrastructure/composition/container";

// Test-only fakes fail if called unexpectedly; no production default/stub exists.
const unexpected = async (): Promise<never> => {
  throw new Error("Unexpected fake-port call");
};

function fakeStorage(): StoragePort {
  return {
    users: {
      create: unexpected,
      findByEmail: unexpected,
      findByUsername: unexpected,
      findById: unexpected,
      searchPublic: unexpected,
      updateProfile: unexpected,
    },
    sessions: {
      create: unexpected,
      findByTokenHash: unexpected,
      revoke: unexpected,
      deleteExpired: unexpected,
    },
    posts: {
      create: unexpected,
      findById: unexpected,
      delete: unexpected,
      listByAuthorIds: unexpected,
    },
    friendships: {
      createCanonicalPair: unexpected,
      removePair: unexpected,
      listFriendIds: unexpected,
    },
    conversations: {
      findByPair: unexpected,
      findById: unexpected,
      createWithFirstMessage: unexpected,
    },
    messages: { create: unexpected, listByConversation: unexpected },
  };
}

describe("component composition", () => {
  it("wires the intended storage slices and only FriendLookup into PostManager", async () => {
    const storage = fakeStorage();
    const userServices: UserServices = {
      register: unexpected,
      authenticate: unexpected,
      validateSession: unexpected,
      logout: unexpected,
      searchUsers: unexpected,
    };
    const lookup = {
      getFriendIds: vi.fn(async (userId: string) => [userId + "-friend"]),
      privateHelper: () => "not-a-port",
    };
    const friends: FriendManagerPorts = {
      friendServices: {
        addFriend: unexpected,
        removeFriend: unexpected,
        getFriends: unexpected,
      },
      friendLookup: lookup,
    };
    const posts: PostServices = { createPost: unexpected, getFeed: unexpected };
    const messages: MessageServices = {
      sendMessage: unexpected,
      getConversation: unexpected,
      getMessages: unexpected,
    };
    const facade: HttpRequests = {
      register: unexpected,
      authenticate: unexpected,
      logout: unexpected,
      requireIdentity: unexpected,
      searchUsers: unexpected,
      createPost: unexpected,
      getFeed: unexpected,
      addFriend: unexpected,
      removeFriend: unexpected,
      getFriends: unexpected,
      sendMessage: unexpected,
      getConversation: unexpected,
      getMessages: unexpected,
    };
    let postDependencies: PostManagerDependencies | undefined;

    const output = composeApplication(storage, {
      userManager: ({ storage: slice }) => {
        expect(slice).toEqual({
          users: storage.users,
          sessions: storage.sessions,
        });
        return userServices;
      },
      friendManager: ({ storage: slice }) => {
        expect(slice).toEqual({
          users: storage.users,
          friendships: storage.friendships,
        });
        return friends;
      },
      postManager: (dependencies) => {
        postDependencies = dependencies;
        return posts;
      },
      messageService: (dependencies) => {
        expect(Object.keys(dependencies)).toEqual(["storage"]);
        expect(dependencies.storage).toEqual({
          users: storage.users,
          conversations: storage.conversations,
          messages: storage.messages,
        });
        return messages;
      },
      applicationApi: (dependencies) => {
        expect(dependencies).toEqual({
          userOperations: userServices,
          postOperations: posts,
          friendOperations: friends.friendServices,
          messageOperations: messages,
        });
        return facade;
      },
    });

    expect(output).toBe(facade);
    expect(postDependencies?.storage).toEqual({ posts: storage.posts });
    expect(Object.keys(postDependencies?.friendLookup ?? {})).toEqual([
      "getFriendIds",
    ]);
    expect(await postDependencies?.friendLookup.getFriendIds("u1")).toEqual([
      "u1-friend",
    ]);
    expect(lookup.getFriendIds).toHaveBeenCalledWith("u1");
  });
});
