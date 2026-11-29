import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabaseClient } from "@/infrastructure/database/prisma-client";
import { PrismaStorage } from "@/components/storage/prisma-storage";
import { FriendManager } from "@/components/friend-manager/friend-manager";
import { UserManager } from "@/components/user-manager/user-manager";
import { createUserSecurity } from "@/infrastructure/security/user-security";
import { createFriendApi } from "@/components/application-api/friend-api";
import type { PublicUser } from "@/architecture/contracts/domain";

const database = process.env.MININET_TEST_DATABASE ?? "";
const url = process.env.DATABASE_URL ?? "";
if (
  !/^mininet_test_[0-9a-f]{32}$/.test(database) ||
  new URL(url).pathname !== `/${database}`
)
  throw new Error("Friend integration requires the isolated runner database.");
let client: ReturnType<typeof createDatabaseClient>;
let storage: PrismaStorage;
let friends: FriendManager;
let users: UserManager;
let alice: PublicUser, bob: PublicUser, carol: PublicUser;
let token: string;
const marker = `friend_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
beforeAll(async () => {
  client = createDatabaseClient(url);
  const [identity] = await client.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (identity.name !== database)
    throw new Error("Isolated database identity mismatch.");
  storage = new PrismaStorage(client);
  friends = new FriendManager(storage);
  users = new UserManager(storage, createUserSecurity());
  const register = (name: string) =>
    users.register({
      email: `${marker}_${name}@example.test`,
      username: `${marker}_${name}`,
      displayName: `${marker} ${name}`,
      password: "Friend-fixture-password!",
    });
  [alice, bob, carol] = await Promise.all([
    register("alice"),
    register("bob"),
    register("carol"),
  ]);
  token = (
    await users.authenticate({
      email: `${marker}_alice@example.test`,
      password: "Friend-fixture-password!",
    })
  ).rawToken;
});
afterAll(async () => {
  if (client) await client.$disconnect();
});
describe("real mutual friend management", () => {
  it("concurrent reversed adds create one pair visible from both accounts", async () => {
    await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        i % 2
          ? friends.addFriend({ user: alice }, bob.id)
          : friends.addFriend({ user: bob }, alice.id),
      ),
    );
    expect(await friends.getFriends({ user: alice })).toEqual([bob]);
    expect(await friends.getFriends({ user: bob })).toEqual([alice]);
    expect(await friends.getFriendIds(carol.id)).toEqual([]);
    expect(
      await client.friendship.count({
        where: { OR: [{ userLowId: alice.id }, { userHighId: alice.id }] },
      }),
    ).toBe(1);
  });
  it("removal is mutual, idempotent, and cannot remove another pair", async () => {
    await friends.addFriend({ user: bob }, carol.id);
    await friends.removeFriend({ user: alice }, carol.id);
    expect(await friends.getFriendIds(carol.id)).toEqual([bob.id]);
    await friends.removeFriend({ user: bob }, alice.id);
    await friends.removeFriend({ user: bob }, alice.id);
    expect(await friends.getFriends({ user: alice })).toEqual([]);
    expect(await friends.getFriends({ user: bob })).toEqual([carol]);
  });
  it("rejects self, invalid and missing targets without persistence changes", async () => {
    const count = await client.friendship.count();
    await expect(
      friends.addFriend({ user: alice }, alice.id),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      friends.addFriend({ user: alice }, "bad"),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      friends.addFriend({ user: alice }, randomUUID()),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await client.friendship.count()).toBe(count);
  });
  it("bounds public search, excludes self and does not search private email", async () => {
    const actor = { user: alice };
    const results = await users.searchUsers(actor, marker.toUpperCase());
    expect(results.map((user) => user.id).sort()).toEqual(
      [bob.id, carol.id].sort(),
    );
    expect(results.length).toBeLessThanOrEqual(20);
    expect(Object.keys(results[0]).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    expect(
      await users.searchUsers(actor, `${marker}_bob@example.test`),
    ).toEqual([]);
    expect(await users.searchUsers(actor, "  ")).toEqual([]);
    await expect(
      users.searchUsers(actor, "x".repeat(81)),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
  it("returns at most 20 deterministically ordered matches for a broad search", async () => {
    const account = await storage.users.findByEmail(
      `${marker}_bob@example.test`,
    );
    const prefix = `limit_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const names = Array.from(
      { length: 22 },
      (_, index) => `${prefix}_${String(index).padStart(2, "0")}`,
    );
    await Promise.all(
      names.map((username) =>
        storage.users.create({
          email: `${username}@example.test`,
          username,
          displayName: username,
          passwordHash: account!.passwordHash,
        }),
      ),
    );
    const results = await users.searchUsers({ user: alice }, prefix);
    expect(results).toHaveLength(20);
    expect(results.map((user) => user.username)).toEqual(names.slice(0, 20));
  });
  it("validates caller from session and rejects forged caller fields", async () => {
    const api = createFriendApi(users, friends);
    const context = { sessionToken: token };
    await expect(
      api.addFriend(context, { friendId: bob.id, userId: carol.id }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(api.getFriends({ sessionToken: null })).rejects.toMatchObject({
      code: "AUTHENTICATION_ERROR",
    });
    await api.addFriend(context, { friendId: bob.id });
    expect((await api.getFriends(context)).map((user) => user.id)).toEqual([
      bob.id,
    ]);
    expect(await friends.getFriendIds(carol.id)).toEqual([bob.id]);
    await users.logout(token);
    await expect(
      api.removeFriend(context, { friendId: bob.id }),
    ).rejects.toMatchObject({ code: "AUTHENTICATION_ERROR" });
    expect(await friends.getFriendIds(alice.id)).toEqual([bob.id]);
  });
});
