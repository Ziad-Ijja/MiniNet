# MiniNet

A university architecture project: a small social network built as a modular
monolith with explicit components and connectors.

**Current scope:** architecture, application foundation, PostgreSQL Storage, and
registration/login/session/logout, mutual friend management, and publications with
a friend-only feed, plus private messaging, packaged with PostgreSQL for a local Docker demonstration.
See [progress](docs/PROGRESS.md) and the
[implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery status.

Submission material: [nine-page French architecture report](docs/report/mininet-report.pdf),
[editable report/export instructions](docs/report/README.md),
[10-15 minute demo guide](docs/demo.md), and [final conformance audit](docs/architecture/final-audit.md).

## Architecture

The six logical server components are ApplicationAPI, UserManager, PostManager,
FriendManager, MessageService, and Storage. HTTP route adapters and their facade
belong to ApplicationAPI. Business components use explicit ports; Prisma is
encapsulated by Storage. Their typed contracts, transport helpers, and factory
wiring exist; all four business implementations and the full facade use real Storage.
There are no placeholder successful service implementations.

Read the [architecture baseline](docs/architecture/README.md),
[ACME model](docs/architecture/mininet.acme),
[traceability matrix](docs/architecture/traceability.md), and
[original course/assignment references](docs/references/README.md).
The [Stage 3 contract guide](docs/architecture/contracts.md) explains identity,
internal session issuance versus public DTOs, repository guarantees, and checker limits.
Agents must read [AGENTS.md](AGENTS.md) before working.
The [Storage guide](docs/architecture/storage.md) covers migrations, transaction
guarantees, cursor semantics, server-only ownership, and isolated tests.
The [authentication guide](docs/architecture/authentication.md) covers session
security, HTTP routes, protected rendering, and browser verification.
The [posts/feed guide](docs/architecture/posts-feed.md) covers all post kinds,
friend-only pagination and the narrow FriendLookup connection.
The [messaging guide](docs/architecture/messages.md) covers private conversations,
participant authorization and persistence.

## Run the demonstration (teacher setup)

Install and start Docker with Compose v2 or newer, using Linux containers
(Docker Desktop on Windows/macOS). Allow internet access for the first build.
From a fresh checkout, run:

```sh
docker compose up --build
```

Open [localhost:3000](http://localhost:3000) after the application is healthy.
No Node.js, pnpm, PostgreSQL installation, `.env` file, or cloud account is needed.
Keep the terminal running; the first build downloads the pinned images and locked
dependencies. Startup waits for PostgreSQL, applies committed migrations, and
seeds the demonstration accounts before serving the production application.
Two services remain running: `app` and `db`; `initialize` exits successfully.

Sign in at `/login` using **alice@mininet.example.test**,
**bob@mininet.example.test**, or **carol@mininet.example.test**, all with password
**MiniNet-demo-2026!**. These are public local demonstration accounts. You can also
register a new account. Login opens `/feed`. Open **Manage friends** to search by name
or username and add/remove mutual friendships. Use **Refresh friends** or reload to
see changes made in another account. Publish text, an image URL or a link on the
feed page; friends see it after refresh. Your feed shows friends' posts, including
the Alice/Bob demo connection, and excludes your own posts. Text/captions allow
500 characters; image/link addresses must use HTTP(S), up to 2048 characters.
Use **Load more** for older updates. Open **Messages**, search for a recipient and
select **Message** to read or start your private conversation. Messages allow up to
2,000 characters. History starts oldest first; use **Load more messages** and
**Refresh conversation** to read later messages/replies. Friendship is not required
and removing a friendship preserves existing conversations.

Ctrl+C stops the attached services. To start again, use the same startup command.
For background execution, status, logs, and shutdown while preserving data:

```sh
docker compose up --build --detach
docker compose ps --all
docker compose logs --tail 100 app initialize db
docker compose down
```

The named `demo_postgres_data` volume preserves accounts, sessions, and seeded
data across shutdown/recreation. Initialization is repeatable and does not reset
tables or replace existing passwords. PostgreSQL has no published host port;
only the application is published on loopback. Use the exact `localhost` URL so
the browser origin matches `APP_ORIGIN`. Production cookies remain Secure and
HttpOnly; use a browser supporting Secure cookies on localhost (verified in Chromium).
For a non-local deployment, HTTPS and deployment configuration are needed.

For a different local port, set `APP_PORT` before starting, for example:

```powershell
$env:APP_PORT = "3001"
docker compose up --build
```

```sh
APP_PORT=3001 docker compose up --build
```

Then open `http://localhost:3001`. The default allowed origin follows `APP_PORT`.
If an existing developer `.env` or environment sets `APP_ORIGIN`, update it to the
same origin or remove that override. `COMPOSE_PROJECT_NAME` overrides the default
`mininet-demo` project name; use a unique value and port for each concurrent demo.
These Docker defaults are independent of the developer `DATABASE_URL` and
`POSTGRES_*` variables: the demo uses its own database on the private Compose network.

### Destructive demonstration reset

This permanently deletes **this Compose project's demonstration database**.
Do this only when deliberately discarding its accounts and messages, never as
part of normal startup or verification:

```sh
docker compose down --volumes
docker compose up --build
```

See the [deployment guide](docs/architecture/deployment.md) for image targets,
startup ordering, isolation, and the reproducibility acceptance check.

## Developer prerequisites

- Node.js 22 LTS: `.nvmrc` pins **22.23.5**. The manifest also permits Node
  `^22.13.0 || ^24.0.0`; the initial local checks use Node 22.13.0.
- pnpm **12.15.0**, matching `packageManager` in `package.json`.
- Docker with Compose, running Linux containers, for the local PostgreSQL service.
- Internet access for the initial dependency/image downloads.

Versions are pinned in `package.json` and `pnpm-lock.yaml`: Next.js 16.4.6,
React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Zod 4.6.7, and Vitest 5.1.2.
The local database is PostgreSQL 17.12 Alpine, pinned by image digest in Compose.
Prisma CLI/client/pg adapter are pinned to 7.10.1, pg to 8.23.1, and the seed uses
@node-rs/argon2 2.2.2. Prisma 7 is a supported release line with the schema/client
APIs used here. Install-script permissions are explicitly allowlisted in
`pnpm-workspace.yaml`; no blanket native-script permission is needed.
Playwright 1.65.1 supplies the real Chromium authentication journey.

If pnpm is not installed, install the pinned version using your normal Node setup:

```sh
npm install --global pnpm@12.15.0
```

## Local setup

From the repository root, first copy `.env.example` to `.env` (Prisma's config
loads this file during generation):

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```sh
# macOS / Linux
cp .env.example .env
```

Then install locked dependencies and generate the client:

```sh
pnpm install --frozen-lockfile
pnpm db:generate
```

These are local demo defaults, not deployment credentials. Keep `.env` out of Git.
The server validates that `DATABASE_URL` is a PostgreSQL URL at startup without
including credentials in configuration errors. No database connection is made
by the landing page.

Start the developer database and application:

```sh
pnpm db:up
pnpm db:deploy
pnpm db:seed
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The page uses local fonts and assets,
so building or rendering it does not fetch fonts/images from an external service.
The landing page can run without the database container, but `.env` is still
required for server environment validation.
Use `/register` to create an account, `/login` to sign in and open `/feed`, and `/account` to see
your server-validated identity and log out. `APP_ORIGIN` must exactly match the
browser origin, including hostname and port, for state-changing requests.

Stop the development server with Ctrl+C. Stop PostgreSQL while retaining its data:

```sh
pnpm db:down
```

For concurrent worktrees, choose a different `COMPOSE_PROJECT_NAME` and
`POSTGRES_PORT` in each checkout's `.env`, update the `DATABASE_URL` port to match,
and use a different application port, for example `pnpm dev --port 3001`, with
`APP_ORIGIN=http://localhost:3001`.
The database is published only on localhost. Do not change database credentials
on an existing volume expecting the database to reinitialize automatically.

## Checks and production build

```sh
pnpm lint
pnpm check:boundaries
pnpm typecheck
pnpm format:check
pnpm test
pnpm test:integration
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:compose
pnpm build
pnpm start
```

After `pnpm db:generate`, `typecheck` generates Next.js route types, so it works
on a fresh checkout without first running the application.
`test` exercises environment validation, import-boundary negative fixtures,
composition wiring, DTO/error mapping, and pagination limits, not unimplemented
social features. `pnpm test:watch` starts Vitest in watch mode; `pnpm format` formats
code/configuration. `test` also covers cursor decoding/UUID canonicalization;
`test:integration` owns a unique disposable PostgreSQL Compose project/database,
applies migrations to an empty database, seeds twice, runs repository tests, checks
a real database restart, and removes only its verified isolated volume. It never
resets the developer database. Docker must be running; failures are not skipped.
`test:auth` and `test:e2e` are equivalent for the current authentication coverage:
both provision that isolated database, build/start the production app on an owned
loopback port, verify HTTP security and sessions across a real app restart, and
run Chromium registration/login/protected-page/logout checks. Neither targets
the developer database. Run either alias once; the browser requires the Chromium
installation above. Screenshots and transient reports stay in ignored `output/`.
`test:compose` copies Git-tracked/unignored source into an ignored clean fixture
without `.env`, dependencies, or build output. It runs the teacher's startup
command under a unique project/free port, verifies seeded login and Chromium,
reruns initialization, recreates the containers with the same volume, and checks
data/session persistence and logout. It removes only its verified disposable
project/volume. It requires Docker and the local Playwright Chromium installation.
Reviewed source documentation is excluded from bulk formatting.
Build and type generation share `.next` output: run those commands sequentially.

To inspect the developer database:

```sh
docker compose -f compose.dev.yaml ps
docker compose -f compose.dev.yaml logs db
```

`pnpm db:deploy` applies committed migrations without resetting data. For a new
schema change during development, use `pnpm db:migrate --name <description>` and
review/commit the resulting SQL, preserving custom constraints/triggers.

### Local demonstration data

`pnpm db:seed` is repeatable and does not reset tables or replace existing account
passwords. It creates fake accounts `alice@mininet.example.test`,
`bob@mininet.example.test`, and `carol@mininet.example.test`, with local demo
password **MiniNet-demo-2026!** (Argon2id hashes only in the database). It also
creates one friendship, text/image/link posts, and a private message. These are
public demonstration credentials, never real accounts. Sign in at `/login`.
The image reference uses the app's existing localhost:3000 icon;
adjust it if using a different demo origin. No sessions are seeded.

### Destructive local database reset

Only for disposable local development data. This deletes the Compose project's
PostgreSQL volume and all its data; it is not part of normal startup or testing:

```sh
docker compose -f compose.dev.yaml down --volumes
pnpm db:up
pnpm db:deploy
pnpm db:seed
```

## Repository layout

```text
app/                           Next.js pages, root layout, and styles
src/infrastructure/config/     Validated server-only environment access
src/architecture/              Shared domain, internal records, errors, service/repository ports
src/components/application-api/ Authentication/friend facades and HTTP adapters, contracts and mapping
src/components/friend-manager/ Mutual friend operations and narrow FriendLookup
src/components/user-manager/   Accounts, passwords, sessions and safe user lookup
src/ui/                       Browser forms and reusable presentation
src/infrastructure/composition/ Typed full/partial factory wiring and real six-component assembly
src/infrastructure/security/  Injected Argon2id/token/clock helpers
src/components/storage/        PrismaStorage repositories and scoped keyset cursors
src/infrastructure/database/   Server-only Prisma PostgreSQL adapter
prisma/                        Schema, committed migrations, repeatable demo seed
scripts/check-boundaries.mjs   TypeScript AST dependency-policy checker
tests/unit/                    Configuration, composition, transport, boundary fixtures
tests/integration/             Real PostgreSQL repository/auth/friend/post/feed/message verification
tests/e2e/                     Production Chromium authentication/friend/feed/message journeys
docs/                          Architecture, sources, implementation plan, progress
compose.dev.yaml               Local PostgreSQL service
compose.test.yaml              Runner-owned disposable integration database
compose.yaml                   Production demonstration app/database/initialization
Dockerfile                     Pinned multistage web and initialization images
```

All six core components are implemented. Stage 10 consolidates final conformance,
the report and the demonstration script; the full prototype is not yet declared complete.
Keep code and traceability documentation synchronized as those layers are added.
