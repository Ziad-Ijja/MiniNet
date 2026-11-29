# Reproducible local deployment

The teacher entry point is `docker compose up --build` from a fresh checkout,
with Docker/Compose running Linux containers and internet available for the first
build. No environment-file copy or host Node/PostgreSQL installation is needed.
The [README](../../README.md) contains the runnable commands and demo credentials.

## Physical deployment and architectural ownership

`compose.yaml` runs `app` and `db` as two long-lived services, plus `initialize`
as a short-lived migration/seed task. All six logical server components continue
to belong to the modular monolith; packaging does not introduce new business
components, connectors, or ports. Prisma, SQL migration tooling, and seed adapters
remain within Storage's implementation boundary.

Startup dependencies use Compose's documented
[health/success conditions](https://docs.docker.com/compose/how-tos/startup-order/):

1. PostgreSQL starts and passes `pg_isready`.
2. `initialize` runs the installed Prisma CLI's `migrate deploy` then `db seed`
   (the same operations as `pnpm db:deploy` and `pnpm db:seed`). Failed migration or seed
   prevents startup; it does not fall back to an empty database.
3. `app` starts after successful initialization and healthy PostgreSQL. Its health
   check requests `/login` using Node's built-in HTTP fetch. This checks HTTP
   readiness; database initialization has its own preceding gate.

The web image starts the actual Next production server. Authentication still
flows through ApplicationAPI -> UserManager -> Storage -> PostgreSQL. Protected
SSR enters the same application facade. No health route bypasses these boundaries.
Compose health dependencies gate startup; they do not continuously replay
migrations after a later database failure. Restart the normal Compose deployment
after correcting such a failure and inspect logs rather than resetting data.

## Images and build targets

`Dockerfile` uses `node:22.23.5-bookworm-slim` pinned to multi-platform digest
`sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb`.
Registry inspection confirmed the tag/digest before use. Debian/glibc supports the
native Argon2 package; OpenSSL and CA certificates are installed for Prisma's
migration engine. See the official [Node image source](https://github.com/nodejs/docker-node).
The PostgreSQL 17.12 Alpine image reuses the digest already tested by Storage.

- `dependencies`: installs pnpm 12.15.0 and `pnpm install --frozen-lockfile`, using
  the committed manifest, multi-document pnpm lockfile, and native-script allowlist.
- `source`: copies the permitted source and generates Prisma 7.10.1. Its synthetic
  build URL only satisfies configuration validation; no database is contacted.
- `initialize`: retains Prisma CLI/tsx and seed source to apply committed migrations
  and the existing idempotent seed. It runs as the unprivileged `node` user.
  It invokes installed CLI files directly so pnpm does not attempt a runtime
  dependency reconciliation or require writable dependency directories.
- `build`: sets `MININET_STANDALONE=1` to compile Next using
  `output: "standalone"` and local assets/fonts. Normal local builds retain the
  default output so the documented `pnpm start` remains supported.
- `application`: contains traced standalone runtime dependencies and static assets,
  runs as `node`, and starts `node server.js` on container port 3000. Build tools
  and seed source are unnecessary in this final web target.

Both targets share Docker build layers. `.dockerignore` excludes developer
environments, dependencies/build output, task worktrees, test artifacts, PDFs,
and agent documentation. No developer secrets are copied into images. Runtime
database settings come from Compose; nothing requires a real secret at build time.

## Configuration, state, and isolation

The default browser URL is `http://localhost:3000`, published only on loopback.
`APP_PORT` changes the host port and its default `APP_ORIGIN`; an explicit
`APP_ORIGIN` must match the browser exactly. The application's database URL always
uses the internal service host `db`, independently of developer database settings.
The fixed local demonstration credentials are public defaults, not deployment
secrets. Production session-cookie flags are preserved, including Secure.

`demo_postgres_data` is a named volume. Normal stop/down does not remove it;
explicit `down --volumes` is the destructive reset documented separately.
Initialization can be rerun with `docker compose run --rm initialize`; it applies
pending migrations and idempotently seeds fake data without replacing existing
credentials, sessions, or tables.

The demo defaults to project `mininet-demo`, while `compose.dev.yaml` defaults to
`mininet-dev`. `COMPOSE_PROJECT_NAME` can override either. Give concurrent checkouts
different names/ports; keep the same project name to reconnect to an existing
volume. The existing `compose.test.yaml` integration runner continues to own a
separate uniquely named test database/project and its own cleanup.

## Acceptance evidence

`pnpm test:compose` implements the packaging gate in
[`scripts/test-compose.mjs`](../../scripts/test-compose.mjs). It copies current
tracked/unignored source into `output/mininet-compose-test-<uuid>/` without `.env`,
`node_modules`, `.next`, `.git`, or worktrees. This represents a clean checkout
including the reviewed pending packaging change. It sets only a unique Compose
project name and free localhost port; it uses the actual default Compose file and
literal `docker compose up --build` command.

It checks healthy production services and successful initialization, demo login,
guest/origin denial and cookie flags, and all current Chromium journeys (six after Stage 9)
against the container. It compares row counts and a user-ID fingerprint after
repeated initialization, then performs `down` without deleting the volume and
starts again. New container IDs prove actual recreation; the same session remains
valid and can then be revoked by logout. Stage 9 also exchanges new private messages
and both participants reread their exact IDs/content after recreation. Host-side acceptance requests
close their connections to avoid stale keep-alive sockets across synchronous
browser/Compose subprocesses. Ownership labels are verified before
removing only the disposable project's containers/network/volume. Source snapshots
and logs stay ignored for inspection; there is no broad Docker cleanup.

Actual execution results are recorded in [PROGRESS.md](../PROGRESS.md) and
[validation.md](validation.md). Images include manifests for multiple architectures;
an amd64 run does not claim an ARM runtime test. Final full-project verification,
social features, and architecture parser/diagram limitations remain separate gates.
