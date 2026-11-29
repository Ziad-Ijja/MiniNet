import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabaseClient } from "@/infrastructure/database/prisma-client";
import { PrismaStorage } from "@/components/storage/prisma-storage";
import { MessageService } from "@/components/message-service/message-service";
import { UserManager } from "@/components/user-manager/user-manager";
import { FriendManager } from "@/components/friend-manager/friend-manager";
import { createUserSecurity } from "@/infrastructure/security/user-security";
import type { AuthenticatedActor } from "@/architecture/contracts/domain";

const database = process.env.MININET_TEST_DATABASE ?? "";
const url = process.env.DATABASE_URL ?? "";
if (
  !/^mininet_test_[0-9a-f]{32}$/.test(database) ||
  new URL(url).pathname !== `/${database}`
)
  throw new Error("Message integration requires the isolated runner database.");
let client: ReturnType<typeof createDatabaseClient>;
let storage: PrismaStorage;
let messages: MessageService;
let alice: AuthenticatedActor,
  bob: AuthenticatedActor,
  carol: AuthenticatedActor;
const marker = `msg_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
beforeAll(async () => {
  client = createDatabaseClient(url);
  const [identity] = await client.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (identity.name !== database)
    throw new Error("Isolated database identity mismatch.");
  storage = new PrismaStorage(client);
  messages = new MessageService(storage);
  const users = new UserManager(storage, createUserSecurity());
  [alice, bob, carol] = await Promise.all(
    ["alice", "bob", "carol"].map(async (name) => ({
      user: await users.register({
        email: `${marker}_${name}@example.test`,
        username: `${marker}_${name}`,
        displayName: name,
        password: "Message-fixture-password!",
      }),
    })),
  );
});
afterAll(async () => {
  if (client) await client.$disconnect();
});
describe("real private messaging", () => {
  it("concurrent first messages retain one canonical pair and every message", async () => {
    expect(await messages.getConversation(alice, bob.user.id)).toBeNull();
    const sent = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        index % 2
          ? messages.sendMessage(bob, alice.user.id, {
              content: `reply${index}`,
            })
          : messages.sendMessage(alice, bob.user.id, {
              content: `hello${index}`,
            }),
      ),
    );
    expect(new Set(sent.map((message) => message.conversationId)).size).toBe(1);
    const conversation = (await messages.getConversation(bob, alice.user.id))!;
    expect(
      await client.conversation.count({ where: { id: conversation.id } }),
    ).toBe(1);
    const page = await messages.getMessages(alice, conversation.id, {
      limit: 50,
      cursor: null,
    });
    expect(page.items.map((message) => message.id).sort()).toEqual(
      sent.map((message) => message.id).sort(),
    );
  });
  it("outsider cannot read or choose another pair as a write destination", async () => {
    const conversation = (await messages.getConversation(alice, bob.user.id))!;
    await expect(
      messages.getMessages(carol, conversation.id, { limit: 20, cursor: null }),
    ).rejects.toMatchObject({ code: "AUTHORIZATION_ERROR" });
    await expect(
      messages.getMessages(carol, randomUUID(), { limit: 20, cursor: null }),
    ).rejects.toMatchObject({ code: "AUTHORIZATION_ERROR" });
    const sent = await messages.sendMessage(carol, bob.user.id, {
      content: "Separate pair",
    });
    expect(sent.conversationId).not.toBe(conversation.id);
    expect(
      (
        await messages.getMessages(alice, conversation.id, {
          limit: 50,
          cursor: null,
        })
      ).items,
    ).toHaveLength(8);
  });
  it("stable oldest-first pagination handles timestamp ties and rejects cross-conversation cursors", async () => {
    const conversation = (await messages.getConversation(alice, bob.user.id))!;
    const other = (await messages.getConversation(carol, bob.user.id))!;
    await client.message.updateMany({
      where: { conversationId: conversation.id },
      data: { createdAt: new Date("2026-11-01T12:00:00.000Z") },
    });
    const ids: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await messages.getMessages(bob, conversation.id, {
        limit: 3,
        cursor,
      });
      expect(page.items.length).toBeLessThanOrEqual(3);
      ids.push(...page.items.map((message) => message.id));
      cursor = page.nextCursor;
      if (cursor)
        await expect(
          messages.getMessages(bob, other.id, { limit: 3, cursor }),
        ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    } while (cursor);
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(8);
    expect(ids).toEqual([...ids].sort());
  });
  it("friend removal preserves conversation access and later replies", async () => {
    const friends = new FriendManager(storage);
    await friends.addFriend(alice, bob.user.id);
    const conversation = (await messages.getConversation(alice, bob.user.id))!;
    await friends.removeFriend(bob, alice.user.id);
    await messages.sendMessage(bob, alice.user.id, {
      content: "Still private after removal",
    });
    const history = await messages.getMessages(alice, conversation.id, {
      limit: 50,
      cursor: null,
    });
    expect(history.items.at(-1)?.content).toBe("Still private after removal");
  });
  it("invalid/self/missing recipient and content never create empty conversations", async () => {
    const count = await client.conversation.count();
    for (const recipient of [alice.user.id, "bad", randomUUID()])
      await expect(
        messages.sendMessage(alice, recipient, { content: "Hello" }),
      ).rejects.toBeDefined();
    for (const content of [" ", "x".repeat(2001)])
      await expect(
        messages.sendMessage(alice, carol.user.id, { content }),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(await client.conversation.count()).toBe(count);
    expect(await messages.getConversation(alice, carol.user.id)).toBeNull();
    await expect(
      messages.getMessages(
        alice,
        (await messages.getConversation(alice, bob.user.id))!.id,
        { limit: 51, cursor: null },
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
