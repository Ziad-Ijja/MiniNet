import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { UserStorage } from "@/architecture/ports/storage.port";
import type { UserSecurity } from "@/architecture/contracts/internal";
import type { UserServices } from "@/architecture/ports/component-ports";
import type { AuthenticationRequests } from "@/components/application-api/ports";
import { UserManager } from "@/components/user-manager/user-manager";
import { createAuthenticationApi } from "@/components/application-api/authentication-api";
import { handleAuthenticationRoute } from "@/components/application-api/auth-http";
import { composeAuthentication } from "@/infrastructure/composition/container";

const now = new Date("2026-11-29T10:00:00Z");
const user = {
  id: "u1",
  username: "alice",
  displayName: "Alice",
  createdAt: now,
};
const rawToken = "a".repeat(43);
const registration = {
  email: " ALICE@EXAMPLE.TEST ",
  username: " Alice ",
  displayName: " Alice ",
  password: "A-fixture-password!",
};
const never = async (): Promise<never> => {
  throw new Error("Unexpected fake-port call");
};

function fixture() {
  const storage: UserStorage = {
    users: {
      create: vi.fn(async (input) => ({ ...user, ...input })),
      findByEmail: vi.fn(async () => null),
      findByUsername: vi.fn(async () => null),
      findById: never,
      searchPublic: vi.fn(async () => [user]),
      updateProfile: never,
    },
    sessions: {
      create: vi.fn(async (input) => ({ id: "s1", createdAt: now, ...input })),
      findByTokenHash: vi.fn(async () => null),
      revoke: vi.fn(async () => undefined),
      deleteExpired: never,
    },
  };
  const security: UserSecurity = {
    passwords: {
      dummyHash: "dummy-hash",
      hash: vi.fn(async () => "argon2id-test-hash"),
      verify: vi.fn(async () => true),
    },
    tokens: { create: () => rawToken, hash: (token) => `hashed:${token}` },
    now: () => now,
    sessionLifetimeMs: 7000,
  };
  return { storage, security, manager: new UserManager(storage, security) };
}

describe("UserManager authentication", () => {
  it("normalizes identifiers, hashes passwords, and whitelists public registration output", async () => {
    const { manager, storage, security } = fixture();
    expect(await manager.register(registration)).toEqual(user);
    expect(storage.users.create).toHaveBeenCalledWith({
      email: "alice@example.test",
      username: "alice",
      displayName: "Alice",
      passwordHash: "argon2id-test-hash",
    });
    expect(security.passwords.hash).toHaveBeenCalledWith(registration.password);
  });

  it.each([
    { password: "short" },
    { password: "x".repeat(129) },
    { username: "bad name" },
    { displayName: " " },
    { email: "broken" },
    { actorId: "other-user" },
  ])("rejects invalid registration before hashing: %j", async (change) => {
    const { manager, security } = fixture();
    await expect(
      manager.register({ ...registration, ...change }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(security.passwords.hash).not.toHaveBeenCalled();
  });

  it("rejects duplicate account identifiers", async () => {
    const { manager, storage } = fixture();
    vi.mocked(storage.users.findByUsername).mockResolvedValue(user);
    await expect(manager.register(registration)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect(storage.users.create).not.toHaveBeenCalled();
  });

  it("issues a fresh token but persists only its hash and finite expiry", async () => {
    const { manager, storage } = fixture();
    vi.mocked(storage.users.findByEmail).mockResolvedValue({
      ...user,
      email: "alice@example.test",
      passwordHash: "existing-hash",
    });
    const grant = await manager.authenticate({
      email: " ALICE@EXAMPLE.TEST ",
      password: registration.password,
    });
    expect(grant).toEqual({
      user,
      rawToken,
      expiresAt: new Date(now.getTime() + 7000),
    });
    expect(storage.sessions.create).toHaveBeenCalledWith({
      userId: user.id,
      tokenHash: `hashed:${rawToken}`,
      expiresAt: grant.expiresAt,
    });
    expect(JSON.stringify(grant.user)).not.toMatch(/email|password|token/i);
  });

  it("uses the same public error for unknown accounts and incorrect passwords", async () => {
    const f = fixture();
    await expect(
      f.manager.authenticate({
        email: "unknown@example.test",
        password: registration.password,
      }),
    ).rejects.toMatchObject({ code: "AUTHENTICATION_ERROR" });
    expect(f.security.passwords.verify).toHaveBeenCalledWith(
      "dummy-hash",
      registration.password,
    );
    vi.mocked(f.storage.users.findByEmail).mockResolvedValue({
      ...user,
      email: "alice@example.test",
      passwordHash: "existing-hash",
    });
    vi.mocked(f.security.passwords.verify).mockResolvedValue(false);
    await expect(
      f.manager.authenticate({
        email: "alice@example.test",
        password: registration.password,
      }),
    ).rejects.toMatchObject({ code: "AUTHENTICATION_ERROR" });
    expect(f.storage.sessions.create).not.toHaveBeenCalled();
  });

  it.each([null, "", "unknown", "a".repeat(42)])(
    "rejects malformed sessions: %s",
    async (token) => {
      const f = fixture();
      await expect(f.manager.validateSession(token)).rejects.toMatchObject({
        code: "AUTHENTICATION_ERROR",
      });
      expect(f.storage.sessions.findByTokenHash).not.toHaveBeenCalled();
    },
  );

  it.each([-1, 0, 1])(
    "checks persisted expiry against the injected clock: offset %s",
    async (offset) => {
      const f = fixture();
      vi.mocked(f.storage.sessions.findByTokenHash).mockResolvedValue({
        user,
        session: {
          id: "s1",
          userId: user.id,
          createdAt: now,
          tokenHash: "hash",
          expiresAt: new Date(now.getTime() + offset),
        },
      });
      if (offset > 0)
        expect(await f.manager.validateSession(rawToken)).toEqual({ user });
      else
        await expect(f.manager.validateSession(rawToken)).rejects.toMatchObject(
          { code: "AUTHENTICATION_ERROR" },
        );
    },
  );

  it("rejects unknown/revoked sessions and revokes logout by token hash only", async () => {
    const f = fixture();
    await expect(f.manager.validateSession(rawToken)).rejects.toMatchObject({
      code: "AUTHENTICATION_ERROR",
    });
    await f.manager.logout(rawToken);
    expect(f.storage.sessions.revoke).toHaveBeenCalledWith(
      `hashed:${rawToken}`,
    );
    await f.manager.logout(null);
    expect(f.storage.sessions.revoke).toHaveBeenCalledTimes(1);
  });
});

describe("authentication facade and HTTP adapter", () => {
  function fakeApi(): AuthenticationRequests {
    return {
      register: vi.fn(async () => ({ ...user, createdAt: now.toISOString() })),
      authenticate: vi.fn(async () => ({
        user,
        rawToken,
        expiresAt: new Date("2030-01-01T00:00:00Z"),
      })),
      logout: vi.fn(async () => undefined),
      requireIdentity: vi.fn(async () => ({ user })),
      searchUsers: never,
    };
  }
  function request(
    path: string,
    body: string | null,
    headers: Record<string, string> = {},
  ) {
    return new NextRequest(`https://mininet.example.test/api/auth/${path}`, {
      method: path === "session" ? "GET" : "POST",
      headers: {
        Origin: "https://mininet.example.test",
        "Content-Type": "application/json",
        ...headers,
      },
      ...(body === null ? {} : { body }),
    });
  }
  it("keeps auth composition independent from future social factories", () => {
    const f = fixture();
    const api = fakeApi();
    expect(
      composeAuthentication(f.storage, {
        userManager: ({ storage }) => {
          expect(Object.keys(storage)).toEqual(["users", "sessions"]);
          return f.manager;
        },
        authenticationApi: (users) => {
          expect(users).toBe(f.manager);
          return api;
        },
      }),
    ).toBe(api);
  });
  it("rejects a submitted actor ID before invoking UserManager", async () => {
    const services = {
      register: vi.fn(),
      authenticate: vi.fn(),
      validateSession: never,
      logout: never,
      searchUsers: never,
    } satisfies UserServices;
    const api = createAuthenticationApi(services);
    await expect(
      api.register({ ...registration, userId: "forged" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      api.authenticate({
        email: "alice@example.test",
        password: registration.password,
        actorId: "forged",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(services.register).not.toHaveBeenCalled();
    expect(services.authenticate).not.toHaveBeenCalled();
  });
  it("sets a Secure/HttpOnly/Lax cookie but never serializes raw token/hash/email", async () => {
    const api = fakeApi();
    const response = await handleAuthenticationRoute(
      "login",
      request("login", "{}"),
      () => ({
        api,
        origin: "https://mininet.example.test",
        secureCookies: true,
      }),
    );
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`mininet_session=${rawToken}`);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=lax/);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).not.toMatch(
      /rawToken|passwordHash|email|a{43}/,
    );
  });
  it.each<Record<string, string>>([
    { Origin: "https://attacker.test" },
    { Origin: "null" },
    { "sec-fetch-site": "cross-site" },
  ])("rejects cross-origin mutation metadata: %j", async (headers) => {
    const api = fakeApi();
    const response = await handleAuthenticationRoute(
      "logout",
      request("logout", "{}", headers),
      () => ({
        api,
        origin: "https://mininet.example.test",
        secureCookies: true,
      }),
    );
    expect(response.status).toBe(403);
    expect(api.logout).not.toHaveBeenCalled();
  });
  it.each(["application/json-not-really", "text/plain"])(
    "rejects misleading content type %s",
    async (type) => {
      const api = fakeApi();
      const response = await handleAuthenticationRoute(
        "login",
        request("login", "{}", { "Content-Type": type }),
        () => ({
          api,
          origin: "https://mininet.example.test",
          secureCookies: true,
        }),
      );
      expect(response.status).toBe(400);
      expect(api.authenticate).not.toHaveBeenCalled();
    },
  );
  it.each(["{broken", JSON.stringify({ password: "x".repeat(17000) })])(
    "rejects malformed/oversized body",
    async (body) => {
      const api = fakeApi();
      const response = await handleAuthenticationRoute(
        "login",
        request("login", body),
        () => ({
          api,
          origin: "https://mininet.example.test",
          secureCookies: true,
        }),
      );
      expect(response.status).toBe(400);
      expect(api.authenticate).not.toHaveBeenCalled();
    },
  );
  it("revokes and clears logout cookies while rejecting body/query actor spoofing", async () => {
    const api = fakeApi();
    const runtime = () => ({
      api,
      origin: "https://mininet.example.test",
      secureCookies: true,
    });
    const response = await handleAuthenticationRoute(
      "logout",
      request("logout", "{}", { Cookie: `mininet_session=${rawToken}` }),
      runtime,
    );
    expect(response.status).toBe(204);
    expect(api.logout).toHaveBeenCalledWith({ sessionToken: rawToken });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    const bad = await handleAuthenticationRoute(
      "logout",
      request("logout", '{"userId":"other"}'),
      runtime,
    );
    expect(bad.status).toBe(400);
    const query = await handleAuthenticationRoute(
      "session",
      request("session?userId=other", null),
      runtime,
    );
    expect(query.status).toBe(400);
  });
});
