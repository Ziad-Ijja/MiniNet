import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const root = process.cwd();
const suffix = randomUUID().replaceAll("-", "");
const project = `mininet-compose-test-${suffix}`;
const fixture = path.join(root, "output", project);
fs.mkdirSync(fixture, { recursive: true });
const log = fs.openSync(path.join(root, "output", `${project}.log`), "w");
const environment = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) =>
      !key.startsWith("COMPOSE_") && key !== "APP_ORIGIN" && key !== "APP_PORT",
  ),
);
environment.COMPOSE_PROJECT_NAME = project;
environment.NEXT_TELEMETRY_DISABLED = "1";

function command(executable, args, { capture = false, cwd = fixture } = {}) {
  const result = spawnSync(executable, args, {
    cwd,
    env: environment,
    encoding: "utf8",
    stdio: capture ? "pipe" : ["ignore", log, log],
    timeout: 180000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${executable} ${args[0]} failed (${result.status}).`);
  return result.stdout?.trim();
}
const compose = (args, options) =>
  command("docker", ["compose", ...args], options);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A tracked/unignored source snapshot includes pending packaging files but no
// developer .env, .next, node_modules, .git, or worktrees. It is a clean-build
// acceptance fixture, not a linked worktree or another branch.
const files = command(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { capture: true, cwd: root },
).split("\0");
for (const relative of new Set(files.filter(Boolean))) {
  const source = path.resolve(root, relative);
  const target = path.resolve(fixture, relative);
  assert.ok(source.startsWith(`${root}${path.sep}`));
  assert.ok(target.startsWith(`${fixture}${path.sep}`));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}
for (const forbidden of [".env", "node_modules", ".next", ".git", "worktrees"])
  assert.equal(fs.existsSync(path.join(fixture, forbidden)), false);

const defaults = JSON.parse(
  compose(["config", "--format", "json"], { capture: true }),
);
assert.equal(
  defaults.services.app.environment.APP_ORIGIN,
  "http://localhost:3000",
);
assert.equal(String(defaults.services.app.ports[0].published), "3000");
assert.equal(defaults.services.app.ports[0].host_ip, "127.0.0.1");
assert.equal(defaults.services.db.ports, undefined);

const listener = net.createServer();
await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
environment.APP_PORT = String(listener.address().port);
await new Promise((resolve) => listener.close(resolve));
const origin = `http://localhost:${environment.APP_PORT}`;
environment.MININET_AUTH_ORIGIN = origin;
const volume = `${project}_demo_postgres_data`;
let attached;
let started = false;

function containers() {
  const ids = compose(["ps", "--all", "--quiet"], { capture: true })
    .split(/\s+/)
    .filter(Boolean);
  return ids.length
    ? JSON.parse(command("docker", ["inspect", ...ids], { capture: true }))
    : [];
}
function assertOwnership() {
  assert.match(project, /^mininet-compose-test-[0-9a-f]{32}$/);
  const owned = containers();
  for (const container of owned) {
    assert.equal(
      container.Config.Labels["com.docker.compose.project"],
      project,
    );
    assert.ok(
      ["db", "app", "initialize"].includes(
        container.Config.Labels["com.docker.compose.service"],
      ),
    );
  }
  const volumes = command("docker", ["volume", "ls", "--format", "{{.Name}}"], {
    capture: true,
  }).split(/\s+/);
  if (volumes.includes(volume)) {
    const [record] = JSON.parse(
      command("docker", ["volume", "inspect", volume], { capture: true }),
    );
    assert.equal(record.Labels["com.docker.compose.project"], project);
    assert.equal(
      record.Labels["com.docker.compose.volume"],
      "demo_postgres_data",
    );
  }
  return owned;
}
async function start() {
  // Exercise the teacher's literal command. Only the project name and free
  // localhost port are isolated; no additional Compose files or .env are used.
  attached = spawn("docker", ["compose", "up", "--build"], {
    cwd: fixture,
    env: environment,
    stdio: ["ignore", log, log],
  });
  let spawnError;
  attached.on("error", (error) => (spawnError = error));
  for (let attempt = 0; attempt < 300; attempt++) {
    if (spawnError) throw spawnError;
    if (attached.exitCode !== null)
      throw new Error("Compose exited before the demo became healthy.");
    const current = assertOwnership();
    const service = (name) =>
      current.find(
        (item) => item.Config.Labels["com.docker.compose.service"] === name,
      );
    if (
      service("app")?.State.Health?.Status === "healthy" &&
      service("db")?.State.Health?.Status === "healthy" &&
      service("initialize")?.State.Status === "exited" &&
      service("initialize")?.State.ExitCode === 0
    )
      return current;
    const initializer = service("initialize");
    if (
      initializer?.State.Status === "exited" &&
      initializer.State.ExitCode !== 0
    )
      throw new Error("Database initialization failed.");
    await pause(1000);
  }
  throw new Error(
    "Compose readiness deadline exceeded; inspect the owned log.",
  );
}
async function down(removeVolume) {
  assertOwnership();
  compose(["down", "--timeout", "10", ...(removeVolume ? ["--volumes"] : [])]);
  if (attached && attached.exitCode === null) {
    const child = attached;
    for (let attempt = 0; attempt < 50 && child.exitCode === null; attempt++)
      await pause(100);
    if (child.exitCode === null) child.kill();
  }
  attached = undefined;
}
async function api(endpoint, body, { cookie, originHeader = origin } = {}) {
  return fetch(`${origin}${endpoint}`, {
    method: body === undefined ? "GET" : "POST",
    redirect: "manual",
    headers: {
      // Synchronous browser/Compose subprocesses can outlive an HTTP keep-alive
      // socket. Each acceptance request owns its connection, including restarts.
      Connection: "close",
      ...(body === undefined
        ? {}
        : { "Content-Type": "application/json", Origin: originHeader }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
function snapshot() {
  assertOwnership();
  return compose(
    [
      "exec",
      "-T",
      "db",
      "psql",
      "-U",
      "mininet",
      "-d",
      "mininet",
      "-At",
      "-c",
      `SELECT json_build_object(
        'users', (SELECT count(*) FROM users),
        'sessions', (SELECT count(*) FROM sessions),
        'posts', (SELECT count(*) FROM posts),
        'friends', (SELECT count(*) FROM friendships),
        'conversations', (SELECT count(*) FROM conversations),
        'messages', (SELECT count(*) FROM messages),
        'user_ids', (SELECT md5(string_agg(id::text, ',' ORDER BY id)) FROM users))`,
    ],
    { capture: true },
  );
}

try {
  assert.equal(containers().length, 0);
  const existing = command(
    "docker",
    ["volume", "ls", "--format", "{{.Name}}"],
    {
      capture: true,
    },
  ).split(/\s+/);
  assert.equal(existing.includes(volume), false);
  started = true;
  const first = await start();
  console.log(
    "PASS: clean source and empty volume start healthy with docker compose up --build.",
  );
  assert.equal((await api("/api/auth/session")).status, 401);
  assert.equal((await api("/account")).status, 307);
  const credentials = {
    email: "alice@mininet.example.test",
    password: "MiniNet-demo-2026!",
  };
  assert.equal(
    (
      await api("/api/auth/login", credentials, {
        originHeader: "https://attacker.test",
      })
    ).status,
    403,
  );
  const login = await api("/api/auth/login", credentials);
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie") ?? "";
  assert.ok(/; HttpOnly/i.test(setCookie), "Missing HttpOnly cookie flag.");
  assert.ok(/; Secure/i.test(setCookie), "Missing Secure cookie flag.");
  assert.ok(/; SameSite=lax/i.test(setCookie), "Missing SameSite cookie flag.");
  const cookie = setCookie.split(";")[0];
  assert.equal(
    (await api("/api/auth/session", undefined, { cookie })).status,
    200,
  );
  const publicData = await login.json();
  assert.equal(
    /passwordHash|tokenHash|rawToken/.test(JSON.stringify(publicData)),
    false,
  );
  command(process.execPath, ["node_modules/@playwright/test/cli.js", "test"], {
    cwd: root,
  });
  console.log(
    "PASS: seeded login, HTTP security and Chromium journeys against the production container.",
  );

  // Verify newly written application messages can be reread after recreation,
  // beyond merely comparing seeded row counts. Alice/Bob are public demo users.
  const recipientSearch = await api("/api/users/search?q=bob", undefined, {
    cookie,
  });
  assert.equal(recipientSearch.status, 200);
  const recipient = (await recipientSearch.json()).data.find(
    (user) => user.username === "bob_demo",
  );
  assert.ok(recipient);
  const persistentText = `Container persistence ${suffix}`;
  const sentResponse = await api(
    "/api/messages",
    { recipientId: recipient.id, content: persistentText },
    { cookie },
  );
  assert.equal(sentResponse.status, 201);
  const sent = (await sentResponse.json()).data;
  const replyLogin = await api("/api/auth/login", {
    email: "bob@mininet.example.test",
    password: credentials.password,
  });
  assert.equal(replyLogin.status, 200);
  const replyCookie = (replyLogin.headers.get("set-cookie") ?? "").split(
    ";",
  )[0];
  assert.ok(replyCookie.startsWith("mininet_session="));
  const replyText = `Container reply ${suffix}`;
  const replyResponse = await api(
    "/api/messages",
    {
      recipientId: publicData.data.id,
      content: replyText,
    },
    { cookie: replyCookie },
  );
  assert.equal(replyResponse.status, 201);
  const reply = (await replyResponse.json()).data;
  assert.equal(reply.conversationId, sent.conversationId);
  const messagePath = `/api/conversations/${sent.conversationId}/messages?limit=50`;
  const beforeHistory = await api(messagePath, undefined, { cookie });
  assert.equal(beforeHistory.status, 200);
  assert.ok(
    (await beforeHistory.json()).data.items.some(
      (message) => message.id === sent.id && message.content === persistentText,
    ),
  );

  const before = snapshot();
  compose(["run", "--rm", "initialize"]);
  assert.equal(
    snapshot(),
    before,
    "Repeated initialization changed existing demo data.",
  );
  await down(false);
  const second = await start();
  for (const service of ["app", "db"]) {
    const id = (list) =>
      list.find(
        (item) => item.Config.Labels["com.docker.compose.service"] === service,
      ).Id;
    assert.notEqual(
      id(first),
      id(second),
      "Restart must recreate the owned containers.",
    );
  }
  assert.equal(
    snapshot(),
    before,
    "Database state changed across container recreation.",
  );
  assert.equal(
    (await api("/api/auth/session", undefined, { cookie })).status,
    200,
  );
  const afterHistory = await api(messagePath, undefined, { cookie });
  assert.equal(afterHistory.status, 200);
  assert.ok(
    (await afterHistory.json()).data.items.some(
      (message) => message.id === sent.id && message.content === persistentText,
    ),
  );
  for (const readerCookie of [cookie, replyCookie]) {
    const history = await api(messagePath, undefined, { cookie: readerCookie });
    assert.equal(history.status, 200);
    const records = (await history.json()).data.items;
    assert.ok(
      records.some(
        (message) =>
          message.id === sent.id && message.content === persistentText,
      ),
    );
    assert.ok(
      records.some(
        (message) => message.id === reply.id && message.content === replyText,
      ),
    );
  }
  console.log(
    "PASS: both participants reread their newly exchanged private messages after app/database recreation.",
  );
  assert.equal((await api("/api/auth/logout", {}, { cookie })).status, 204);
  assert.equal(
    (await api("/api/auth/session", undefined, { cookie })).status,
    401,
  );
  console.log(
    "PASS: repeated initialization is safe; data and session survive app/database recreation; logout revokes the session.",
  );
} finally {
  try {
    if (started) await down(true);
    console.log(
      `Cleaned only owned project ${project} and its disposable volume.`,
    );
  } finally {
    fs.closeSync(log);
  }
}
