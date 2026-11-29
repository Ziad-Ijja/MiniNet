import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { FriendStorage } from "@/architecture/ports/storage.port";
import type { UserServices } from "@/architecture/ports/component-ports";
import { DomainError } from "@/architecture/errors/domain-error";
import { FriendManager } from "@/components/friend-manager/friend-manager";
import { createFriendApi } from "@/components/application-api/friend-api";
import { handleFriendRoute } from "@/components/application-api/friend-http";

const alice = {
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice",
  displayName: "Alice",
  createdAt: new Date("2026-11-29"),
};
const bob = {
  ...alice,
  id: "00000000-0000-4000-8000-000000000002",
  username: "bob",
  displayName: "Bob",
};
const actor = { user: alice };
const never = async (): Promise<never> => {
  throw new Error("Unexpected fake-port call");
};
function fixture() {
  const storage: FriendStorage = {
    users: {
      create: never,
      findByEmail: never,
      findByUsername: never,
      findById: vi.fn(async () => bob),
      searchPublic: never,
      updateProfile: never,
    },
    friendships: {
      createCanonicalPair: vi.fn(async () => ({
        userLowId: alice.id,
        userHighId: bob.id,
        createdAt: new Date(),
      })),
      removePair: vi.fn(async () => {}),
      listFriendIds: vi.fn(async () => [bob.id]),
    },
  };
  const users: UserServices = {
    register: never,
    authenticate: never,
    logout: never,
    validateSession: vi.fn(async (token) => {
      if (token !== "session") throw new DomainError("AUTHENTICATION_ERROR");
      return actor;
    }),
    searchUsers: vi.fn(async () => [bob]),
  };
  const manager = new FriendManager(storage);
  const api = createFriendApi(users, manager);
  return { storage, manager, users, api };
}
describe("FriendManager", () => {
  it.each([
    alice.id,
    alice.id.toUpperCase(),
    "broken",
    "",
    "https://example.test",
  ])("rejects self or invalid target %s before Storage", async (target) => {
    const { manager, storage } = fixture();
    await expect(manager.addFriend(actor, target)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(manager.removeFriend(actor, target)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(storage.users.findById).not.toHaveBeenCalled();
    expect(storage.friendships.removePair).not.toHaveBeenCalled();
  });
  it("rejects missing target instead of creating an orphan", async () => {
    const { manager, storage } = fixture();
    vi.mocked(storage.users.findById).mockResolvedValue(null);
    await expect(manager.addFriend(actor, bob.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(storage.friendships.createCanonicalPair).not.toHaveBeenCalled();
  });
  it("normalizes target and scopes all mutations to the authenticated actor", async () => {
    const { manager, storage } = fixture();
    await manager.addFriend(actor, bob.id.toUpperCase());
    await manager.removeFriend(actor, bob.id);
    expect(storage.friendships.createCanonicalPair).toHaveBeenCalledWith(
      alice.id,
      bob.id,
    );
    expect(storage.friendships.removePair).toHaveBeenCalledWith(
      alice.id,
      bob.id,
    );
  });
  it("provides a narrow ID lookup and sanitizes friend summaries", async () => {
    const { manager, storage } = fixture();
    vi.mocked(storage.users.findById).mockResolvedValue({
      ...bob,
      passwordHash: "private",
    } as typeof bob);
    expect(await manager.getFriendIds(alice.id)).toEqual([bob.id]);
    expect(await manager.getFriends(actor)).toEqual([bob]);
  });
});

const origin = "http://localhost:3000";
function http(
  operation: "search" | "list" | "add" | "remove",
  path: string,
  body?: unknown,
  cookie = "session",
  headers: Record<string, string> = {},
) {
  const { api, storage, users } = fixture();
  const request = new NextRequest(origin + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Cookie: `mininet_session=${cookie}`,
      Origin: origin,
      "Content-Type": "application/json",
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    result: handleFriendRoute(operation, request, () => ({ api, origin })),
    storage,
    users,
  };
}
describe("friend HTTP boundary and facade", () => {
  it.each(["add", "remove"] as const)(
    "rejects forged caller fields on %s",
    async (operation) => {
      const { result, storage } = http(operation, "/api/friends", {
        friendId: bob.id,
        userId: bob.id,
      });
      expect((await result).status).toBe(400);
      expect(storage.friendships.createCanonicalPair).not.toHaveBeenCalled();
      expect(storage.friendships.removePair).not.toHaveBeenCalled();
    },
  );
  it.each(["list", "add", "remove", "search"] as const)(
    "denies a guest %s",
    async (operation) => {
      const { result, storage, users } = http(
        operation,
        operation === "search" ? "/api/users/search?q=bob" : "/api/friends",
        operation === "add" || operation === "remove"
          ? { friendId: bob.id }
          : undefined,
        "invalid",
      );
      expect((await result).status).toBe(401);
      expect(storage.friendships.listFriendIds).not.toHaveBeenCalled();
      expect(storage.friendships.createCanonicalPair).not.toHaveBeenCalled();
      expect(users.searchUsers).not.toHaveBeenCalled();
    },
  );
  it.each([
    "/api/users/search",
    "/api/users/search?q=bob&q=alice",
    "/api/users/search?q=bob&actorId=forged",
  ])("rejects malformed query %s", async (path) => {
    expect((await http("search", path).result).status).toBe(400);
  });
  it("rejects cross-origin mutations and unexpected mutation queries", async () => {
    expect(
      (
        await http("add", "/api/friends", { friendId: bob.id }, "session", {
          Origin: "https://attacker.test",
        }).result
      ).status,
    ).toBe(403);
    expect(
      (
        await http("remove", "/api/friends?actorId=forged", {
          friendId: bob.id,
        }).result
      ).status,
    ).toBe(400);
  });
  it("returns public no-store data through validated identity", async () => {
    const { result, users } = http("search", "/api/users/search?q=bob");
    const response = await result;
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(users.searchUsers).toHaveBeenCalledWith(actor, "bob");
    const json = await response.json();
    expect(Object.keys(json.data[0]).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
  });
});
