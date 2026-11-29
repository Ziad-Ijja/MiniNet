import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import fs from "node:fs";

const database = process.env.MININET_TEST_DATABASE ?? "";
if (
  !/^mininet_test_[0-9a-f]{32}$/.test(database) ||
  new URL(process.env.DATABASE_URL ?? "").pathname !== `/${database}`
)
  throw new Error(
    "Refusing auth process tests outside the isolated runner database.",
  );
const probe = net.createServer();
await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const environment = {
  ...process.env,
  APP_ORIGIN: origin,
  MININET_AUTH_ORIGIN: origin,
  NODE_ENV: "production",
  NEXT_TELEMETRY_DISABLED: "1",
};
const next = "node_modules/next/dist/bin/next";

function command(args) {
  const result = spawnSync(process.execPath, args, {
    env: environment,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Auth verification command failed.");
}

let server;
let logs = "";
async function start() {
  logs = "";
  server = spawn(
    process.execPath,
    [next, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { env: environment, stdio: ["ignore", "pipe", "pipe"] },
  );
  const output = (chunk) => {
    logs = (logs + chunk.toString()).slice(-12000);
  };
  server.stdout.on("data", output);
  server.stderr.on("data", output);
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null)
      throw new Error(`Auth server exited before readiness. ${logs}`);
    try {
      if ((await fetch(`${origin}/login`)).status === 200) return;
    } catch {
      /* Wait for only this owned process. */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Auth server readiness timed out. ${logs}`);
}
async function stop() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const child = server;
  server = undefined;
  const exit = new Promise((resolve) =>
    child.once("exit", () => resolve(true)),
  );
  const deadline = (ms) =>
    new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), ms);
      timer.unref();
    });
  child.kill();
  if (!(await Promise.race([exit, deadline(5000)]))) {
    // Only this runner's own child is eligible for bounded forced termination.
    child.kill("SIGKILL");
    if (!(await Promise.race([exit, deadline(3000)])))
      throw new Error(
        "Owned auth server did not terminate within the cleanup deadline.",
      );
  }
}
async function api(
  path,
  body,
  { cookie, headers = {}, method = body === undefined ? "GET" : "POST" } = {},
) {
  return fetch(`${origin}${path}`, {
    method,
    redirect: "manual",
    headers: {
      ...(body === undefined
        ? {}
        : { "Content-Type": "application/json", Origin: origin }),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

try {
  command([next, "build"]);
  await start();
  const key = randomUUID().replaceAll("-", "");
  const registration = {
    email: `http_${key}@example.test`,
    username: `u_${key}`,
    displayName: "HTTP Fixture",
    password: "HTTP-fixture-password-2026!",
  };
  assert.equal(
    (await api("/api/auth/register", { ...registration, actorId: "forged" }))
      .status,
    400,
  );
  assert.equal(
    (
      await api("/api/auth/register", registration, {
        headers: { Origin: "https://attacker.test" },
      })
    ).status,
    403,
  );
  assert.equal((await api("/api/auth/register", registration)).status, 201);
  assert.equal(
    (
      await api("/api/auth/register", {
        ...registration,
        email: registration.email.toUpperCase(),
      })
    ).status,
    409,
  );
  const bad = await api("/api/auth/login", {
    email: registration.email,
    password: "Incorrect-fixture-value!",
  });
  const unknown = await api("/api/auth/login", {
    email: "unknown@example.test",
    password: "Incorrect-fixture-value!",
  });
  assert.equal(bad.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(await bad.text(), await unknown.text());
  assert.equal(
    (
      await api("/api/auth/login", {
        email: registration.email,
        password: registration.password,
        userId: "forged",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await api("/api/auth/login", registration, {
        headers: { "Content-Type": "application/json-not-really" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await api("/api/auth/login", registration, {
        headers: { Origin: "null" },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await api("/api/auth/login", registration, {
        headers: { "sec-fetch-site": "cross-site" },
      })
    ).status,
    403,
  );
  const guest = await api("/account");
  assert.equal(guest.status, 307);
  assert.equal(
    new URL(guest.headers.get("location"), origin).pathname,
    "/login",
  );
  const login = await api("/api/auth/login", {
    email: registration.email,
    password: registration.password,
  });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie") ?? "";
  assert.ok(/HttpOnly/.test(setCookie), "Login cookie must be HttpOnly.");
  assert.ok(
    /Secure/.test(setCookie),
    "Production login cookie must be Secure.",
  );
  assert.ok(
    /SameSite=lax/.test(setCookie),
    "Login cookie must be SameSite=Lax.",
  );
  assert.ok(
    /Max-Age=\d+/.test(setCookie),
    "Login cookie must have finite lifetime.",
  );
  const cookie = setCookie.split(";", 1)[0];
  const token = cookie.split("=", 2)[1];
  const loginText = await login.text();
  assert.ok(!loginText.includes(token));
  assert.doesNotMatch(loginText, /passwordHash|rawToken|tokenHash|email/);
  const userId = JSON.parse(loginText).data.id;
  const session = await api("/api/auth/session", undefined, { cookie });
  assert.equal(session.status, 200);
  assert.equal(session.headers.get("cache-control"), "no-store");
  assert.equal((await session.json()).data.id, userId);
  assert.equal(
    (await api("/api/auth/session?userId=forged", undefined, { cookie }))
      .status,
    400,
  );
  assert.equal(
    (
      await api("/api/auth/session", undefined, {
        cookie: `mininet_session=${"x".repeat(43)}`,
      })
    ).status,
    401,
  );
  const protectedPage = await api("/account", undefined, { cookie });
  assert.equal(protectedPage.status, 200);
  assert.match(protectedPage.headers.get("cache-control") ?? "", /no-store/);
  assert.ok((await protectedPage.text()).includes("HTTP Fixture"));
  assert.equal(
    (
      await api(
        "/api/auth/logout",
        {},
        { cookie, headers: { Origin: "https://attacker.test" } },
      )
    ).status,
    403,
  );
  assert.equal(
    (await api("/api/auth/session", undefined, { cookie })).status,
    200,
  );
  const originalPid = server.pid;
  await stop();
  await start();
  assert.notEqual(server.pid, originalPid);
  const afterRestart = await api("/api/auth/session", undefined, { cookie });
  assert.equal(afterRestart.status, 200);
  assert.equal((await afterRestart.json()).data.id, userId);
  const logout = await api("/api/auth/logout", {}, { cookie });
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get("set-cookie") ?? "", /Max-Age=0/);
  assert.equal(
    (await api("/api/auth/session", undefined, { cookie })).status,
    401,
  );
  assert.equal((await api("/account", undefined, { cookie })).status, 307);
  console.log(
    "PASS: real production HTTP authentication, strict identity/origin boundaries, secure cookies, and persisted session across an actual app-process restart.",
  );
  fs.mkdirSync("output/playwright", { recursive: true });
  command(["node_modules/@playwright/test/cli.js", "test"]);
} finally {
  await stop();
}
