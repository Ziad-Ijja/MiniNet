import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import pg from "pg";

const suffix = randomUUID().replaceAll("-", "");
const project = `mininet-test-${suffix}`;
const database = `mininet_test_${suffix}`;
const environment = { ...process.env, MININET_TEST_DATABASE: database };
const compose = [
  "compose",
  "--project-name",
  project,
  "-f",
  "compose.test.yaml",
];

function command(executable, args, options = {}) {
  const result = spawnSync(executable, args, {
    env: environment,
    encoding: "utf8",
    stdio: options.capture ? "pipe" : "inherit",
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${executable} ${args[0]} failed (${result.status}).`);
  return result.stdout?.trim();
}

// Own a newly named project/volume; never use DATABASE_URL from the developer env
// as a test/reset destination. The only cleanup target is this exact project.
let started = false;
try {
  started = true;
  command("docker", [...compose, "up", "-d", "--wait", "db"]);
  const binding = command("docker", [...compose, "port", "db", "5432"], {
    capture: true,
  });
  const port = Number(binding.split(":").at(-1));
  if (!Number.isInteger(port) || port < 1)
    throw new Error("Invalid isolated database port.");
  let url = `postgresql://mininet_test:mininet_test@127.0.0.1:${port}/${database}?schema=public`;
  const parsed = new URL(url);
  if (
    parsed.pathname !== `/${database}` ||
    !/^mininet_test_[0-9a-f]{32}$/.test(database)
  )
    throw new Error("Refusing non-test database target.");
  environment.DATABASE_URL = url;
  environment.MININET_TEST_PROJECT = project;
  const node = process.execPath;
  const prisma = ["node_modules/prisma/build/index.js"];
  command(node, [...prisma, "generate"]);
  command(node, [...prisma, "migrate", "deploy"]);
  command(node, [...prisma, "migrate", "status"]);
  command(node, [...prisma, "db", "seed"]);
  command(node, [...prisma, "db", "seed"]);
  command(node, [
    "node_modules/vitest/vitest.mjs",
    "run",
    "--config",
    "vitest.integration.config.mts",
  ]);
  if (process.argv.includes("--auth"))
    command(node, ["scripts/test-auth-http.mjs"]);

  // Prove data survives an actual PostgreSQL container restart, not just a new
  // Prisma connection. Integration tests leave deterministic seeded rows behind.
  const countRows = async () => {
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    try {
      const identity = await client.query("SELECT current_database() AS name");
      if (identity.rows[0].name !== database)
        throw new Error("Test database identity mismatch.");
      const result = await client.query(`SELECT
        (SELECT count(*)::int FROM users) AS users,
        (SELECT count(*)::int FROM posts) AS posts,
        (SELECT count(*)::int FROM friendships) AS friendships,
        (SELECT count(*)::int FROM conversations) AS conversations,
        (SELECT count(*)::int FROM messages) AS messages,
        (SELECT md5(string_agg(id::text, ',' ORDER BY id)) FROM users) AS user_ids`);
      return result.rows[0];
    } finally {
      await client.end();
    }
  };
  const before = await countRows();
  if (before.users < 3) throw new Error("No persisted restart evidence.");
  command("docker", [...compose, "restart", "db"]);
  command("docker", [...compose, "up", "-d", "--wait", "db"]);
  // Docker may allocate a different host port for an ephemeral binding after
  // restart. Resolve it again rather than confusing a stale port with lost data.
  const restartedBinding = command(
    "docker",
    [...compose, "port", "db", "5432"],
    { capture: true },
  );
  const restartedPort = Number(restartedBinding.split(":").at(-1));
  if (!Number.isInteger(restartedPort) || restartedPort < 1)
    throw new Error("Invalid restarted test port.");
  url = `postgresql://mininet_test:mininet_test@127.0.0.1:${restartedPort}/${database}?schema=public`;
  const after = await countRows();
  if (JSON.stringify(before) !== JSON.stringify(after))
    throw new Error("Data changed across isolated database restart.");
  console.log(
    `PASS: ${after.users} users and unchanged post/friend/conversation/message counts persisted across a real isolated PostgreSQL restart.`,
  );
} finally {
  if (started && /^mininet-test-[0-9a-f]{32}$/.test(project)) {
    try {
      const id = command("docker", [...compose, "ps", "-aq", "db"], {
        capture: true,
      });
      if (id) {
        const [container] = JSON.parse(
          command("docker", ["inspect", id], { capture: true }),
        );
        if (
          container.Config.Labels["com.docker.compose.project"] !== project ||
          !container.Config.Env.includes(`POSTGRES_DB=${database}`)
        ) {
          throw new Error(
            "Refusing cleanup: container is not the runner's isolated test target.",
          );
        }
      }
      command("docker", [...compose, "down", "--volumes", "--remove-orphans"]);
    } catch {
      console.error(
        `Could not verify/clean isolated project ${project}; no unverified target was removed. Retry cleanup only after checking its ownership.`,
      );
      process.exitCode = 1;
    }
  }
}
