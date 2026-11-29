import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hash, verify } from "@node-rs/argon2";
import { createDatabaseClient } from "@/infrastructure/database/prisma-client";
import { PrismaStorage } from "@/components/storage/prisma-storage";
import { DomainError } from "@/architecture/errors/domain-error";
import { seedDemo, DEMO_PASSWORD, DEMO_USERS } from "../../prisma/demo-data";
import type { Page, Post } from "@/architecture/contracts/domain";

const connectionString = process.env.DATABASE_URL ?? "";
const databaseName = process.env.MININET_TEST_DATABASE ?? "";
if (
  !/^mininet_test_[0-9a-f]{32}$/.test(databaseName) ||
  new URL(connectionString).pathname !== `/${databaseName}`
) {
  throw new Error(
    "Refusing integration tests outside the runner's isolated database. Use pnpm test:integration.",
  );
}
let client: ReturnType<typeof createDatabaseClient>;
let storage: PrismaStorage;
let passwordHash: string;

async function account(label = "user") {
  const suffix = randomUUID().replaceAll("-", "");
  return storage.users.create({
    email: `${label}_${suffix}@example.test`,
    username: `u_${suffix}`,
    displayName: label,
    passwordHash,
  });
}

beforeAll(async () => {
  client = createDatabaseClient(connectionString);
  const identity = await client.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (identity[0].name !== databaseName)
    throw new Error(
      "Connected database identity does not match isolated test target.",
    );
  storage = new PrismaStorage(client);
  passwordHash = await hash("Test-fixture-password-2026!");
});
afterAll(async () => {
  if (client) await client.$disconnect();
});

describe("PostgreSQL Storage repositories", () => {
  it("normalizes account keys, enforces uniqueness, and returns whitelisted public fields", async () => {
    const suffix = randomUUID().replaceAll("-", "");
    const user = await storage.users.create({
      email: `  ALICE_${suffix}@EXAMPLE.TEST  `,
      username: ` U_${suffix} `,
      displayName: " Alice ",
      passwordHash,
    });
    expect(Object.keys(user).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    expect(user.displayName).toBe("Alice");
    expect(user.username).toBe(`u_${suffix}`);
    const internal = await storage.users.findByEmail(
      `ALICE_${suffix}@example.test`,
    );
    expect(internal?.passwordHash).toBe(passwordHash);
    expect(internal?.email).toBe(`alice_${suffix}@example.test`);
    expect(await storage.users.findByUsername(`U_${suffix}`)).toEqual(user);
    expect(await storage.users.findById(user.id)).toEqual(user);
    expect(
      await storage.users.updateProfile(user.id, {
        displayName: "Alice Updated",
      }),
    ).toMatchObject({ displayName: "Alice Updated" });
    const other = await account();
    const search = await storage.users.searchPublic(
      `U_${suffix}`,
      other.id,
      10,
    );
    expect(search.map((row) => row.id)).toEqual([user.id]);
    expect(JSON.stringify(search)).not.toMatch(/passwordHash|email|argon2id/);
    await expect(
      storage.users.create({
        email: `alice_${suffix}@example.test`,
        username: `v_${suffix}`,
        displayName: "Duplicate",
        passwordHash,
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(
      storage.users.create({
        email: `different_${suffix}@example.test`,
        username: `u_${suffix}`,
        displayName: "Duplicate",
        passwordHash,
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("persists hashed sessions, resolves a safe user, revokes idempotently, and cleans expired records", async () => {
    const user = await account();
    const tokenHash = randomUUID().replaceAll("-", "").repeat(2);
    const expiredHash = randomUUID().replaceAll("-", "").repeat(2);
    const expiresAt = new Date(Date.now() + 60000);
    await storage.sessions.create({ userId: user.id, tokenHash, expiresAt });
    await storage.sessions.create({
      userId: user.id,
      tokenHash: expiredHash,
      expiresAt: new Date(0),
    });
    const resolved = await storage.sessions.findByTokenHash(tokenHash);
    expect(resolved?.session.expiresAt).toEqual(expiresAt);
    expect(resolved?.user).toEqual(user);
    expect(JSON.stringify(resolved?.user)).not.toMatch(/email|passwordHash/);
    await expect(
      storage.sessions.create({ userId: user.id, tokenHash, expiresAt }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(
      await storage.sessions.deleteExpired(new Date()),
    ).toBeGreaterThanOrEqual(1);
    expect(await storage.sessions.findByTokenHash(expiredHash)).toBeNull();
    await storage.sessions.revoke(tokenHash);
    await storage.sessions.revoke(tokenHash);
    expect(await storage.sessions.findByTokenHash(tokenHash)).toBeNull();
  });

  it("concurrently creates exactly one mutual canonical friendship and removes both directions", async () => {
    const a = await account();
    const b = await account();
    const rows = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        storage.friendships.createCanonicalPair(
          i % 2 ? a.id.toUpperCase() : b.id,
          i % 2 ? b.id : a.id,
        ),
      ),
    );
    expect(
      new Set(rows.map((row) => `${row.userLowId}/${row.userHighId}`)).size,
    ).toBe(1);
    expect(rows[0].userLowId < rows[0].userHighId).toBe(true);
    expect(await storage.friendships.listFriendIds(a.id)).toEqual([b.id]);
    expect(await storage.friendships.listFriendIds(b.id)).toEqual([a.id]);
    expect(
      await client.friendship.count({
        where: { userLowId: rows[0].userLowId, userHighId: rows[0].userHighId },
      }),
    ).toBe(1);
    await expect(
      storage.friendships.createCanonicalPair(a.id, a.id),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await storage.friendships.removePair(b.id, a.id);
    await storage.friendships.removePair(a.id, b.id);
    expect(await storage.friendships.listFriendIds(a.id)).toEqual([]);
    expect(await storage.friendships.listFriendIds(b.id)).toEqual([]);
  });

  it("persists all post kinds and paginates friend-author data without skipping timestamp ties", async () => {
    const a = await account();
    const b = await account();
    const stranger = await account();
    const rows = await Promise.all(
      Array.from({ length: 7 }, (_, i) =>
        storage.posts.create(
          i % 2 ? a.id : b.id,
          i % 3 === 0
            ? {
                kind: "IMAGE",
                url: "https://example.com/photo.png",
                text: null,
              }
            : i % 3 === 1
              ? { kind: "LINK", url: "https://example.com", text: "a link" }
              : { kind: "TEXT", text: "hello", url: null },
        ),
      ),
    );
    await storage.posts.create(stranger.id, {
      kind: "TEXT",
      text: "not in this dataset",
      url: null,
    });
    const tiedDate = new Date("2026-11-28T10:00:00.123Z");
    await client.post.updateMany({
      where: { id: { in: rows.map((row) => row.id) } },
      data: { createdAt: tiedDate },
    });
    const older = await client.post.create({
      data: {
        authorId: a.id,
        kind: "TEXT",
        text: "older",
        createdAt: new Date("2026-11-27T10:00:00Z"),
      },
    });
    const newer = await client.post.create({
      data: {
        authorId: b.id,
        kind: "TEXT",
        text: "newer",
        createdAt: new Date("2026-11-29T10:00:00Z"),
      },
    });
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page: Page<Post> = await storage.posts.listByAuthorIds(
        [a.id, b.id],
        { limit: 2, cursor },
      );
      seen.push(...page.items.map((row) => row.id));
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen).toEqual([
      newer.id,
      ...rows
        .map((row) => row.id)
        .sort()
        .reverse(),
      older.id,
    ]);
    expect(new Set(seen).size).toBe(9);
    const first = await storage.posts.listByAuthorIds([a.id, b.id], {
      limit: 2,
      cursor: null,
    });
    await expect(
      storage.posts.listByAuthorIds([a.id], {
        limit: 2,
        cursor: first.nextCursor,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const anchor = first.items[1];
    await storage.posts.delete(anchor.id);
    await expect(
      storage.posts.listByAuthorIds([a.id, b.id], {
        limit: 2,
        cursor: first.nextCursor,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(await storage.posts.findById(anchor.id)).toBeNull();
    expect(
      (await storage.posts.listByAuthorIds([], { limit: 2, cursor: null }))
        .items,
    ).toEqual([]);
    expect(JSON.stringify(first.items)).not.toMatch(
      /passwordHash|email|tokenHash/,
    );
  });

  it("concurrently resolves one conversation and inserts every first/next message atomically", async () => {
    const a = await account();
    const b = await account();
    const rows = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        storage.conversations.createWithFirstMessage({
          senderId: i % 2 ? a.id : b.id,
          recipientId: i % 2 ? b.id : a.id,
          content: `message ${i}`,
        }),
      ),
    );
    expect(new Set(rows.map((row) => row.conversation.id)).size).toBe(1);
    const conversation = rows[0].conversation;
    expect(await storage.conversations.findByPair(b.id, a.id)).toMatchObject({
      id: conversation.id,
    });
    expect(await storage.conversations.findById(conversation.id)).toMatchObject(
      { id: conversation.id },
    );
    expect(
      await client.message.count({
        where: { conversationId: conversation.id },
      }),
    ).toBe(10);
    const before = await storage.conversations.findById(conversation.id);
    await expect(
      storage.conversations.createWithFirstMessage({
        senderId: a.id,
        recipientId: b.id,
        content: " ",
      }),
    ).rejects.toBeInstanceOf(DomainError);
    expect(
      await client.message.count({
        where: { conversationId: conversation.id },
      }),
    ).toBe(10);
    expect(
      (await storage.conversations.findById(conversation.id))?.updatedAt,
    ).toEqual(before?.updatedAt);
  });

  it("rolls back a new conversation when its first message fails", async () => {
    const a = await account();
    const b = await account();
    await expect(
      storage.conversations.createWithFirstMessage({
        senderId: a.id,
        recipientId: b.id,
        content: " ",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(await storage.conversations.findByPair(a.id, b.id)).toBeNull();
  });

  it("rejects nonparticipant writes and keyset-paginates message ties within one conversation", async () => {
    const a = await account();
    const b = await account();
    const outsider = await account();
    const first = await storage.conversations.createWithFirstMessage({
      senderId: a.id,
      recipientId: b.id,
      content: "first",
    });
    const extras = await Promise.all(
      Array.from({ length: 6 }, (_, i) =>
        storage.messages.create({
          conversationId: first.conversation.id,
          senderId: b.id,
          content: `reply ${i}`,
        }),
      ),
    );
    await client.message.updateMany({
      where: { conversationId: first.conversation.id },
      data: { createdAt: new Date("2026-11-28T11:00:00Z") },
    });
    await client.message.update({
      where: { id: first.message.id },
      data: { createdAt: new Date("2026-11-28T10:00:00Z") },
    });
    await client.message.update({
      where: { id: extras[5].id },
      data: { createdAt: new Date("2026-11-28T12:00:00Z") },
    });
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await storage.messages.listByConversation(
        first.conversation.id,
        { limit: 2, cursor },
      );
      seen.push(...page.items.map((row) => row.id));
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen).toEqual([
      first.message.id,
      ...extras
        .slice(0, 5)
        .map((row) => row.id)
        .sort(),
      extras[5].id,
    ]);
    await expect(
      storage.messages.create({
        conversationId: first.conversation.id,
        senderId: outsider.id,
        content: "not a participant",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const nextPage = await storage.messages.listByConversation(
      first.conversation.id,
      { limit: 2, cursor: null },
    );
    const other = await storage.conversations.createWithFirstMessage({
      senderId: a.id,
      recipientId: outsider.id,
      content: "different dataset",
    });
    await expect(
      storage.messages.listByConversation(other.conversation.id, {
        limit: 2,
        cursor: nextPage.nextCursor,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("rejects malformed/forged cursors, bad limits and invalid identifiers", async () => {
    const user = await account();
    for (const cursor of [
      "!",
      "not-json",
      Buffer.from(
        JSON.stringify({
          v: 1,
          id: randomUUID(),
          at: new Date().toISOString(),
          scope: "wrong",
        }),
      ).toString("base64url"),
    ]) {
      await expect(
        storage.posts.listByAuthorIds([user.id], { limit: 2, cursor }),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    }
    await expect(
      storage.posts.listByAuthorIds([user.id], { limit: 51, cursor: null }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(storage.users.findById("not-an-id")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("enforces native CHECK, foreign key and participant constraints independently of repositories", async () => {
    const a = await account();
    const b = await account();
    const [low, high] = [a.id, b.id].sort();
    const conversation = await storage.conversations.createWithFirstMessage({
      senderId: a.id,
      recipientId: b.id,
      content: "immutable pair",
    });
    const outsider = await account();
    const [newLow, newHigh] = [a.id, outsider.id].sort();
    await expect(
      client.conversation.update({
        where: { id: conversation.conversation.id },
        data: { participantLowId: newLow, participantHighId: newHigh },
      }),
    ).rejects.toThrow();
    await expect(
      client.user.create({
        data: {
          email: `plain_${randomUUID()}@example.test`,
          username: `plain_${randomUUID().slice(0, 8)}`,
          displayName: "Plain",
          passwordHash: "not-a-hash",
        },
      }),
    ).rejects.toThrow();
    await expect(
      client.friendship.create({ data: { userLowId: high, userHighId: low } }),
    ).rejects.toThrow();
    await expect(
      client.conversation.create({
        data: { participantLowId: a.id, participantHighId: a.id },
      }),
    ).rejects.toThrow();
    await expect(
      client.session.create({
        data: {
          userId: randomUUID(),
          tokenHash: "a".repeat(64),
          expiresAt: new Date(),
        },
      }),
    ).rejects.toThrow();
    await expect(
      client.user.create({
        data: {
          email: "UPPER@EXAMPLE.TEST",
          username: "invalid_upper",
          displayName: "Invalid",
          passwordHash,
        },
      }),
    ).rejects.toThrow();
    await expect(
      storage.posts.create(a.id, { kind: "TEXT", text: "", url: null }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      storage.sessions.create({
        userId: a.id,
        tokenHash: "raw-token-is-not-a-hash",
        expiresAt: new Date(),
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("maps missing records and constraint failures to safe domain errors", async () => {
    await expect(
      storage.users.updateProfile(randomUUID(), { displayName: "Nobody" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const user = await account();
    try {
      await storage.friendships.createCanonicalPair(user.id, randomUUID());
      throw new Error("Expected invalid foreign key");
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect(String(error)).not.toMatch(
        /postgres|INSERT|Foreign key|Prisma|connectionString/,
      );
    }
  });

  it("seeds repeatably with Argon2id hashes and persisted public references", async () => {
    await seedDemo(client);
    const before = {
      users: await client.user.count(),
      posts: await client.post.count(),
      messages: await client.message.count(),
      friendships: await client.friendship.count(),
      conversations: await client.conversation.count(),
    };
    const alice = await client.user.findUniqueOrThrow({
      where: { id: DEMO_USERS[0].id },
    });
    expect(alice.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(await verify(alice.passwordHash, DEMO_PASSWORD)).toBe(true);
    await seedDemo(client);
    expect({
      users: await client.user.count(),
      posts: await client.post.count(),
      messages: await client.message.count(),
      friendships: await client.friendship.count(),
      conversations: await client.conversation.count(),
    }).toEqual(before);
    expect(
      (await client.user.findUniqueOrThrow({ where: { id: alice.id } }))
        .passwordHash,
    ).toBe(alice.passwordHash);
    const fresh = createDatabaseClient(connectionString);
    try {
      expect(
        await new PrismaStorage(fresh).users.findById(alice.id),
      ).toMatchObject({ id: alice.id });
    } finally {
      await fresh.$disconnect();
    }
  });
});
