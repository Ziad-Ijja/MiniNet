import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { MessageStorage } from "@/architecture/ports/storage.port";
import type { ApplicationDependencies } from "@/architecture/ports/component-ports";
import { DomainError } from "@/architecture/errors/domain-error";
import { MessageService } from "@/components/message-service/message-service";
import { createApplicationApi } from "@/components/application-api/message-api";
import { handleMessageRoute } from "@/components/application-api/message-http";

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
};
const carol = { ...alice, id: "00000000-0000-4000-8000-000000000003" };
const conversation = {
  id: "00000000-0000-4000-8000-000000000004",
  participantLowId: alice.id,
  participantHighId: bob.id,
  createdAt: alice.createdAt,
  updatedAt: alice.createdAt,
};
const message = {
  id: "00000000-0000-4000-8000-000000000005",
  conversationId: conversation.id,
  senderId: alice.id,
  content: "Hello",
  createdAt: alice.createdAt,
};
const page = { limit: 20, cursor: null };
const never = async (): Promise<never> => {
  throw new Error("Unexpected fake-port call");
};
function fixture() {
  const storage: MessageStorage = {
    users: {
      create: never,
      findByEmail: never,
      findByUsername: never,
      findById: vi.fn(async () => bob),
      searchPublic: never,
      updateProfile: never,
    },
    conversations: {
      findByPair: vi.fn(async () => conversation),
      findById: vi.fn(async () => conversation),
      createWithFirstMessage: vi.fn(async () => ({ conversation, message })),
    },
    messages: {
      create: never,
      listByConversation: vi.fn(async () => ({
        items: [message],
        nextCursor: null,
      })),
    },
  };
  const service = new MessageService(storage);
  const dependencies: ApplicationDependencies = {
    userOperations: {
      register: never,
      authenticate: never,
      logout: never,
      searchUsers: never,
      validateSession: async (token) => {
        if (token !== "session") throw new DomainError("AUTHENTICATION_ERROR");
        return { user: alice };
      },
    },
    friendOperations: {
      addFriend: never,
      removeFriend: never,
      getFriends: never,
    },
    postOperations: { createPost: never, getFeed: never },
    messageOperations: service,
  };
  return { service, storage, api: createApplicationApi(dependencies) };
}
describe("MessageService ownership and validation", () => {
  it.each(["", " ", "x".repeat(2001)])(
    "rejects invalid message content",
    async (content) => {
      const { service, storage } = fixture();
      await expect(
        service.sendMessage({ user: alice }, bob.id, { content }),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
      expect(
        storage.conversations.createWithFirstMessage,
      ).not.toHaveBeenCalled();
    },
  );
  it.each([alice.id, alice.id.toUpperCase(), "broken", ""])(
    "rejects invalid/self recipient %s",
    async (id) => {
      const { service, storage } = fixture();
      await expect(
        service.sendMessage({ user: alice }, id, { content: "Hello" }),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
      await expect(
        service.getConversation({ user: alice }, id),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
      expect(
        storage.conversations.createWithFirstMessage,
      ).not.toHaveBeenCalled();
    },
  );
  it("checks recipient existence and sends atomically using actor only", async () => {
    const { service, storage } = fixture();
    await service.sendMessage({ user: alice }, bob.id.toUpperCase(), {
      content: " Hello ",
    });
    expect(storage.conversations.createWithFirstMessage).toHaveBeenCalledWith({
      senderId: alice.id,
      recipientId: bob.id,
      content: "Hello",
    });
    vi.mocked(storage.users.findById).mockResolvedValue(null);
    await expect(
      service.sendMessage({ user: alice }, bob.id, { content: "Hello" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      service.getConversation({ user: alice }, bob.id),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("resolves only the actor's pair and permits either participant to read", async () => {
    const { service, storage } = fixture();
    expect(await service.getConversation({ user: alice }, bob.id)).toEqual(
      conversation,
    );
    expect(storage.conversations.findByPair).toHaveBeenCalledWith(
      alice.id,
      bob.id,
    );
    await service.getMessages({ user: bob }, conversation.id, page);
    expect(storage.messages.listByConversation).toHaveBeenCalledWith(
      conversation.id,
      page,
    );
  });
  it("denies outsider/missing conversations alike before reading history", async () => {
    const { service, storage } = fixture();
    await expect(
      service.getMessages({ user: carol }, conversation.id, page),
    ).rejects.toMatchObject({ code: "AUTHORIZATION_ERROR" });
    vi.mocked(storage.conversations.findById).mockResolvedValue(null);
    await expect(
      service.getMessages({ user: alice }, conversation.id, page),
    ).rejects.toMatchObject({ code: "AUTHORIZATION_ERROR" });
    expect(storage.messages.listByConversation).not.toHaveBeenCalled();
  });
  it.each([
    { limit: 0, cursor: null },
    { limit: 51, cursor: null },
    { limit: 1, cursor: "" },
    { limit: 1, cursor: "x".repeat(2049) },
  ])("rejects invalid page $limit", async (query) => {
    const { service } = fixture();
    await expect(
      service.getMessages({ user: alice }, conversation.id, query),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
const origin = "http://localhost:3000";
function http(
  operation: "send" | "resolve" | "history",
  path: string,
  body?: unknown,
  token = "session",
  headers: Record<string, string> = {},
) {
  const { api, storage } = fixture();
  const request = new NextRequest(origin + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Cookie: `mininet_session=${token}`,
      Origin: origin,
      "Content-Type": "application/json",
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    result: handleMessageRoute(
      operation,
      request,
      () => ({ api, origin }),
      conversation.id,
    ),
    storage,
  };
}
describe("message facade and HTTP boundary", () => {
  it.each(["senderId", "conversationId", "actorId"])(
    "rejects forged %s before persistence",
    async (key) => {
      const { result, storage } = http("send", "/api/messages", {
        recipientId: bob.id,
        content: "Hello",
        [key]: conversation.id,
      });
      expect((await result).status).toBe(400);
      expect(
        storage.conversations.createWithFirstMessage,
      ).not.toHaveBeenCalled();
    },
  );
  it.each(["send", "resolve", "history"] as const)(
    "rejects guest %s",
    async (operation) => {
      const { result, storage } = http(
        operation,
        operation === "resolve"
          ? `/api/conversations?recipientId=${bob.id}`
          : "/api/messages",
        operation === "send"
          ? { recipientId: bob.id, content: "Hello" }
          : undefined,
        "invalid",
      );
      expect((await result).status).toBe(401);
      expect(
        storage.conversations.createWithFirstMessage,
      ).not.toHaveBeenCalled();
      expect(storage.messages.listByConversation).not.toHaveBeenCalled();
    },
  );
  it("rejects cross-origin mutation and malformed/extra queries", async () => {
    expect(
      (
        await http(
          "send",
          "/api/messages",
          { recipientId: bob.id, content: "Hi" },
          "session",
          { Origin: "https://attacker.test" },
        ).result
      ).status,
    ).toBe(403);
    for (const path of [
      "/api/conversations",
      `/api/conversations?recipientId=${bob.id}&recipientId=${alice.id}`,
      `/api/conversations?recipientId=${bob.id}&actorId=x`,
    ])
      expect((await http("resolve", path).result).status).toBe(400);
    for (const path of [
      "/api/history?limit=0",
      "/api/history?limit=51",
      "/api/history?cursor=a&cursor=b",
      "/api/history?userId=x",
    ])
      expect((await http("history", path).result).status).toBe(400);
  });
  it("returns safe no-store message data and strictly validates facade input", async () => {
    const response = await http("send", "/api/messages", {
      recipientId: bob.id,
      content: "Hello",
    }).result;
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(Object.keys((await response.json()).data).sort()).toEqual([
      "content",
      "conversationId",
      "createdAt",
      "id",
      "senderId",
    ]);
    const { api } = fixture();
    await expect(
      api.sendMessage({ sessionToken: "session" }, bob.id, {
        content: "Hi",
        senderId: bob.id,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
