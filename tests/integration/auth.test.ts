import { randomUUID, createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { verify } from "@node-rs/argon2";
import { createDatabaseClient } from "@/infrastructure/database/prisma-client";
import { PrismaStorage } from "@/components/storage/prisma-storage";
import { UserManager } from "@/components/user-manager/user-manager";
import { createUserSecurity } from "@/infrastructure/security/user-security";
import { createAuthenticationApi } from "@/components/application-api/authentication-api";

const database = process.env.MININET_TEST_DATABASE ?? "";
const url = process.env.DATABASE_URL ?? "";
if (
  !/^mininet_test_[0-9a-f]{32}$/.test(database) ||
  new URL(url).pathname !== `/${database}`
)
  throw new Error(
    "Authentication integration requires the isolated runner database.",
  );
let client: ReturnType<typeof createDatabaseClient>;
let manager: UserManager;
let storage: PrismaStorage;
const password = "Isolated-auth-fixture-2026!";
function input() {
  const key = randomUUID().replaceAll("-", "");
  return {
    email: `auth_${key}@example.test`,
    username: `u_${key}`,
    displayName: "Auth Fixture",
    password,
  };
}

beforeAll(async () => {
  client = createDatabaseClient(url);
  const identity = await client.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (identity[0].name !== database)
    throw new Error("Isolated database identity mismatch.");
  storage = new PrismaStorage(client);
  manager = new UserManager(storage, createUserSecurity());
});
afterAll(async () => {
  if (client) await client.$disconnect();
});

describe("real UserManager/Storage authentication", () => {
  it("registers normalized accounts with real Argon2id hashes and no private public output", async () => {
    const registration = input();
    const user = await manager.register({
      ...registration,
      email: ` ${registration.email.toUpperCase()} `,
    });
    expect(Object.keys(user).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    const account = await storage.users.findByEmail(registration.email);
    expect(account?.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(await verify(account!.passwordHash, password)).toBe(true);
    expect(account?.passwordHash === password).toBe(false);
  });

  it("handles concurrent case-normalized duplicate registration safely", async () => {
    const registration = input();
    const outcomes = await Promise.allSettled([
      manager.register(registration),
      manager.register({
        ...registration,
        email: registration.email.toUpperCase(),
      }),
    ]);
    expect(
      outcomes.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    const rejected = outcomes.find((result) => result.status === "rejected");
    expect(rejected?.status === "rejected" && rejected.reason.code).toBe(
      "CONFLICT",
    );
  });

  it("persists only a SHA-256 session token hash and validates from a fresh connection", async () => {
    const registration = input();
    const user = await manager.register(registration);
    const grant = await manager.authenticate({
      email: registration.email,
      password,
    });
    expect(grant.rawToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const tokenHash = createHash("sha256").update(grant.rawToken).digest("hex");
    const rows = await client.session.findMany({ where: { userId: user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash === tokenHash).toBe(true);
    expect(rows[0].tokenHash === grant.rawToken).toBe(false);
    const second = createDatabaseClient(url);
    try {
      const other = new UserManager(
        new PrismaStorage(second),
        createUserSecurity(),
      );
      expect((await other.validateSession(grant.rawToken)).user.id).toBe(
        user.id,
      );
    } finally {
      await second.$disconnect();
    }
    const api = createAuthenticationApi(manager);
    await expect(
      api.authenticate({
        email: registration.email,
        password,
        userId: "forged",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    const bad = {
      email: registration.email,
      password: "Incorrect-fixture-value!",
    };
    await expect(manager.authenticate(bad)).rejects.toMatchObject({
      code: "AUTHENTICATION_ERROR",
    });
    await expect(
      manager.authenticate({ ...bad, email: "unknown@example.test" }),
    ).rejects.toMatchObject({ code: "AUTHENTICATION_ERROR" });
  });

  it("rejects unknown/expired/revoked sessions without relying on cleanup", async () => {
    const registration = input();
    await manager.register(registration);
    const grant = await manager.authenticate({
      email: registration.email,
      password,
    });
    const tokenHash = createHash("sha256").update(grant.rawToken).digest("hex");
    await client.session.update({
      where: { tokenHash },
      data: { expiresAt: new Date(0) },
    });
    await expect(manager.validateSession(grant.rawToken)).rejects.toMatchObject(
      { code: "AUTHENTICATION_ERROR" },
    );
    expect(await client.session.count({ where: { tokenHash } })).toBe(1);
    await manager.logout(grant.rawToken);
    await manager.logout(grant.rawToken);
    expect(await client.session.count({ where: { tokenHash } })).toBe(0);
    await expect(manager.validateSession(grant.rawToken)).rejects.toMatchObject(
      { code: "AUTHENTICATION_ERROR" },
    );
    await expect(manager.validateSession("x".repeat(43))).rejects.toMatchObject(
      { code: "AUTHENTICATION_ERROR" },
    );
  });
});
