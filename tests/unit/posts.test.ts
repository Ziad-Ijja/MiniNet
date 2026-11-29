import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { PostContent } from "@/architecture/contracts/domain";
import type { PostStorage } from "@/architecture/ports/storage.port";
import type {
  FriendServices,
  UserServices,
} from "@/architecture/ports/component-ports";
import { DomainError } from "@/architecture/errors/domain-error";
import { PostManager } from "@/components/post-manager/post-manager";
import { createPostApi } from "@/components/application-api/post-api";
import { handlePostRoute } from "@/components/application-api/post-http";

const user = {
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice",
  displayName: "Alice",
  createdAt: new Date("2026-11-29"),
};
const actor = { user };
const friendId = "00000000-0000-4000-8000-000000000002";
const record = {
  id: "00000000-0000-4000-8000-000000000003",
  authorId: user.id,
  author: user,
  kind: "TEXT" as const,
  text: "Hello",
  url: null,
  createdAt: user.createdAt,
  updatedAt: user.createdAt,
};
const never = async (): Promise<never> => {
  throw new Error("Unexpected fake-port call");
};
function fixture() {
  const storage: PostStorage = {
    posts: {
      create: vi.fn(async () => record),
      findById: never,
      delete: never,
      listByAuthorIds: vi.fn(async () => ({
        items: [record],
        nextCursor: null,
      })),
    },
  };
  const lookup = { getFriendIds: vi.fn(async () => [friendId]) };
  const manager = new PostManager(storage, lookup);
  const users: UserServices = {
    register: never,
    authenticate: never,
    logout: never,
    searchUsers: never,
    validateSession: vi.fn(async (token) => {
      if (token !== "session") throw new DomainError("AUTHENTICATION_ERROR");
      return actor;
    }),
  };
  const friends: FriendServices = {
    addFriend: never,
    removeFriend: never,
    getFriends: never,
  };
  const api = createPostApi(users, friends, manager);
  return { storage, lookup, manager, api };
}

describe("PostManager content and friend lookup", () => {
  it.each([
    { kind: "TEXT", text: "  Hello  ", url: null },
    { kind: "IMAGE", text: null, url: "https://example.test/image.png" },
    { kind: "LINK", text: " See this ", url: "http://localhost:3000/" },
  ] satisfies PostContent[])(
    "creates $kind with the authenticated author's ID",
    async (content) => {
      const { manager, storage } = fixture();
      await manager.createPost(actor, content);
      expect(storage.posts.create).toHaveBeenCalledWith(user.id, {
        ...content,
        text: content.text?.trim() ?? null,
      });
    },
  );
  it.each([
    { kind: "TEXT", text: " ", url: null },
    { kind: "TEXT", text: "x".repeat(501), url: null },
    { kind: "TEXT", text: "ok", url: "https://example.test" },
    { kind: "TEXT", text: null, url: null },
    { kind: "UNKNOWN", text: "ok", url: null },
    { kind: "IMAGE", text: "x".repeat(501), url: "https://example.test" },
    { kind: "LINK", text: null, url: null },
    ...[
      "javascript:alert(1)",
      "data:image/png;base64,eA==",
      "ftp://example.test",
      "https://",
      "https://user:secret@example.test",
      "https://example.test/a b",
      "https://example.test/\npath",
      `https://example.test/${"x".repeat(2048)}`,
    ].map((url) => ({ kind: "IMAGE", text: null, url })),
    { kind: "TEXT", text: "ok", url: null, authorId: friendId },
  ])("rejects malformed content before persistence", async (input) => {
    const { manager, storage } = fixture();
    await expect(
      manager.createPost(actor, input as PostContent),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(storage.posts.create).not.toHaveBeenCalled();
  });
  it("accepts length boundary, converts blank caption, and never fetches the reference", async () => {
    const { manager, storage } = fixture();
    await manager.createPost(actor, {
      kind: "TEXT",
      text: "x".repeat(500),
      url: null,
    });
    await manager.createPost(actor, {
      kind: "IMAGE",
      text: "  ",
      url: "  https://example.test/photo.png  ",
    });
    expect(storage.posts.create).toHaveBeenLastCalledWith(user.id, {
      kind: "IMAGE",
      text: null,
      url: "https://example.test/photo.png",
    });
  });
  it("resolves only the narrow lookup anew for every page, never includes self", async () => {
    const { manager, storage, lookup } = fixture();
    lookup.getFriendIds
      .mockResolvedValueOnce([friendId, friendId, user.id])
      .mockResolvedValueOnce([]);
    await manager.getFeed(actor, { limit: 2, cursor: null });
    await manager.getFeed(actor, { limit: 2, cursor: "opaque" });
    expect(lookup.getFriendIds).toHaveBeenCalledTimes(2);
    expect(lookup.getFriendIds).toHaveBeenCalledWith(user.id);
    expect(storage.posts.listByAuthorIds).toHaveBeenNthCalledWith(
      1,
      [friendId],
      { limit: 2, cursor: null },
    );
    expect(storage.posts.listByAuthorIds).toHaveBeenNthCalledWith(2, [], {
      limit: 2,
      cursor: "opaque",
    });
  });
  it.each([0, -1, 51, 1.2, NaN])("rejects page limit %s", async (limit) => {
    const { manager, lookup } = fixture();
    await expect(
      manager.getFeed(actor, { limit, cursor: null }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(lookup.getFriendIds).not.toHaveBeenCalled();
  });
});

const origin = "http://localhost:3000";
function http(
  operation: "create" | "feed",
  path: string,
  body?: unknown,
  token = "session",
  headers: Record<string, string> = {},
) {
  const f = fixture();
  return {
    ...f,
    result: handlePostRoute(
      operation,
      new NextRequest(origin + path, {
        method: operation === "create" ? "POST" : "GET",
        headers: {
          Origin: origin,
          Cookie: `mininet_session=${token}`,
          "Content-Type": "application/json",
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      () => ({ api: f.api, origin }),
    ),
  };
}
describe("post application and HTTP boundary", () => {
  it.each(["create", "feed"] as const)("denies guest %s", async (operation) => {
    const { result, storage, lookup } = http(
      operation,
      operation === "create" ? "/api/posts" : "/api/feed",
      operation === "create"
        ? { kind: "TEXT", text: "ok", url: null }
        : undefined,
      "invalid",
    );
    expect((await result).status).toBe(401);
    expect(storage.posts.create).not.toHaveBeenCalled();
    expect(lookup.getFriendIds).not.toHaveBeenCalled();
  });
  it("rejects forged caller, cross-origin, wrong media, and query extras", async () => {
    const body = { kind: "TEXT", text: "ok", url: null };
    for (const [path, input, headers, status] of [
      ["/api/posts", { ...body, authorId: friendId }, {}, 400],
      ["/api/posts", body, { Origin: "https://attacker.test" }, 403],
      ["/api/posts", body, { "Content-Type": "text/plain" }, 400],
      ["/api/posts?userId=forged", body, {}, 400],
    ] as const) {
      const { result, storage } = http(
        "create",
        path,
        input,
        "session",
        headers,
      );
      expect((await result).status).toBe(status);
      expect(storage.posts.create).not.toHaveBeenCalled();
    }
  });
  it.each([
    "?limit=0",
    "?limit=51",
    "?limit=1.2",
    "?limit=1&limit=2",
    "?cursor=",
    "?cursor=a&cursor=b",
    "?authorId=forged",
    "?limit=1e1",
    "?limit=%20",
  ])("rejects invalid page %s", async (query) => {
    expect((await http("feed", "/api/feed" + query).result).status).toBe(400);
  });
  it("returns created safe DTO and no-store; normalizes page defaults", async () => {
    const created = await http("create", "/api/posts", {
      kind: "TEXT",
      text: "Hello",
      url: null,
    }).result;
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("no-store");
    expect(Object.keys((await created.json()).data.author).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    const { result, storage } = http("feed", "/api/feed");
    expect((await result).status).toBe(200);
    expect(storage.posts.listByAuthorIds).toHaveBeenCalledWith([friendId], {
      limit: 20,
      cursor: null,
    });
  });
});
