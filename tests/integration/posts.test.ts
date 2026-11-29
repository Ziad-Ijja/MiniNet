import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabaseClient } from "@/infrastructure/database/prisma-client";
import { PrismaStorage } from "@/components/storage/prisma-storage";
import { FriendManager } from "@/components/friend-manager/friend-manager";
import { PostManager } from "@/components/post-manager/post-manager";
import { UserManager } from "@/components/user-manager/user-manager";
import { createUserSecurity } from "@/infrastructure/security/user-security";
import { createPostApi } from "@/components/application-api/post-api";
import type {
  AuthenticatedActor,
  PostContent,
} from "@/architecture/contracts/domain";

const database = process.env.MININET_TEST_DATABASE ?? "";
const url = process.env.DATABASE_URL ?? "";
if (
  !/^mininet_test_[0-9a-f]{32}$/.test(database) ||
  new URL(url).pathname !== `/${database}`
)
  throw new Error("Post integration requires isolated runner database.");
let client: ReturnType<typeof createDatabaseClient>,
  storage: PrismaStorage,
  friends: FriendManager,
  posts: PostManager,
  users: UserManager;
let alice: AuthenticatedActor,
  bob: AuthenticatedActor,
  carol: AuthenticatedActor,
  dana: AuthenticatedActor;
const marker = `post_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
beforeAll(async () => {
  client = createDatabaseClient(url);
  const [identity] = await client.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (identity.name !== database)
    throw new Error("Isolated database identity mismatch.");
  storage = new PrismaStorage(client);
  friends = new FriendManager(storage);
  posts = new PostManager(storage, {
    getFriendIds: (id) => friends.getFriendIds(id),
  });
  users = new UserManager(storage, createUserSecurity());
  const register = async (name: string) => ({
    user: await users.register({
      email: `${marker}_${name}@example.test`,
      username: `${marker}_${name}`,
      displayName: name,
      password: "Post-fixture-password!",
    }),
  });
  [alice, bob, carol, dana] = await Promise.all(
    ["alice", "bob", "carol", "dana"].map(register),
  );
});
afterAll(async () => {
  if (client) await client.$disconnect();
});
describe("real post and friend-only feed", () => {
  it("persists all three kinds with safe authors, includes friends only", async () => {
    await friends.addFriend(bob, alice.user.id);
    const content: PostContent[] = [
      {
        kind: "TEXT",
        text: `${marker} <script>alert('safe text')</script>`,
        url: null,
      },
      {
        kind: "IMAGE",
        text: " Picture ",
        url: "https://example.test/picture.png",
      },
      { kind: "LINK", text: null, url: "http://localhost:3000/" },
    ];
    for (const value of content) await posts.createPost(alice, value);
    await posts.createPost(bob, { kind: "TEXT", text: "own", url: null });
    await posts.createPost(carol, {
      kind: "TEXT",
      text: "unrelated",
      url: null,
    });
    const page = await posts.getFeed(bob, { limit: 50, cursor: null });
    expect(page.items).toHaveLength(3);
    expect(new Set(page.items.map((p) => p.kind))).toEqual(
      new Set(["TEXT", "IMAGE", "LINK"]),
    );
    expect(page.items.every((p) => p.authorId === alice.user.id)).toBe(true);
    expect(Object.keys(page.items[0].author).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    expect(
      (await posts.getFeed(carol, { limit: 20, cursor: null })).items,
    ).toEqual([]);
    expect(
      (await posts.getFeed(alice, { limit: 20, cursor: null })).items.map(
        (p) => p.text,
      ),
    ).toEqual(["own"]);
  });
  it("rejects malformed URL/content without writing", async () => {
    const before = await client.post.count();
    for (const value of [
      { kind: "TEXT", text: " ", url: null },
      { kind: "TEXT", text: "x".repeat(501), url: null },
      { kind: "LINK", text: null, url: "javascript:alert(1)" },
      { kind: "IMAGE", text: null, url: "https://user:secret@example.test/x" },
    ] as PostContent[])
      await expect(posts.createPost(alice, value)).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
      });
    expect(await client.post.count()).toBe(before);
  });
  it("uses descending timestamp/UUID keysets with bounded pages and no ties skipped", async () => {
    const tied = new Date("2030-01-01T12:00:00.000Z");
    const ids: string[] = [];
    for (let i = 0; i < 5; i++)
      ids.push(
        (
          await posts.createPost(alice, {
            kind: "TEXT",
            text: `tie${i}`,
            url: null,
          })
        ).id,
      );
    await client.post.updateMany({
      where: { id: { in: ids } },
      data: { createdAt: tied },
    });
    const found: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await posts.getFeed(bob, { limit: 2, cursor });
      expect(page.items.length).toBeLessThanOrEqual(2);
      found.push(...page.items.map((p) => p.id));
      cursor = page.nextCursor;
    } while (cursor);
    expect(found).toHaveLength(8);
    expect(new Set(found).size).toBe(8);
    expect(found.slice(0, 5)).toEqual(ids.sort().reverse());
    await expect(
      posts.getFeed(bob, { limit: 51, cursor: null }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      posts.getFeed(bob, { limit: 1, cursor: "malformed" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
  it("re-resolves membership and rejects stale or cross-scope cursors after removal", async () => {
    await friends.addFriend(bob, dana.user.id);
    await posts.createPost(dana, {
      kind: "TEXT",
      text: "still friend",
      url: null,
    });
    const before = await posts.getFeed(bob, { limit: 1, cursor: null });
    expect(before.nextCursor).toBeTruthy();
    await expect(
      posts.getFeed(carol, { limit: 1, cursor: before.nextCursor }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await friends.removeFriend(bob, alice.user.id);
    const after = await posts.getFeed(bob, { limit: 50, cursor: null });
    expect(after.items.map((p) => p.authorId)).toEqual([dana.user.id]);
    await expect(
      posts.getFeed(bob, { limit: 1, cursor: before.nextCursor }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await friends.removeFriend(bob, dana.user.id);
    expect(
      (await posts.getFeed(bob, { limit: 50, cursor: null })).items,
    ).toEqual([]);
    await expect(
      posts.getFeed(bob, { limit: 1, cursor: before.nextCursor }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
  it("facade validates current session, rejects author spoofing and revoked callers", async () => {
    const api = createPostApi(users, friends, posts);
    const token = (
      await users.authenticate({
        email: `${marker}_alice@example.test`,
        password: "Post-fixture-password!",
      })
    ).rawToken;
    const context = { sessionToken: token };
    await expect(
      api.createPost(context, {
        kind: "TEXT",
        text: "forged",
        url: null,
        authorId: carol.user.id,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const created = await api.createPost(context, {
      kind: "TEXT",
      text: "actual author",
      url: null,
    });
    expect(created.author.id).toBe(alice.user.id);
    await users.logout(token);
    await expect(api.getFeed(context, {})).rejects.toMatchObject({
      code: "AUTHENTICATION_ERROR",
    });
    await expect(
      api.createPost(
        { sessionToken: null },
        { kind: "TEXT", text: "guest", url: null },
      ),
    ).rejects.toMatchObject({ code: "AUTHENTICATION_ERROR" });
  });
});
