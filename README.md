# MiniNet

A university architecture project: a small social network built as a modular
monolith with explicit components and connectors.

**Current scope:** architecture, application foundation, PostgreSQL Storage, and
registration/login/session/logout with a protected account page. Social features
and full-stack Docker packaging follow in later stages. See [progress](docs/PROGRESS.md) and the
[implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery status.

## Architecture

The six logical server components are ApplicationAPI, UserManager, PostManager,
FriendManager, MessageService, and Storage. HTTP route adapters and their facade
belong to ApplicationAPI. Business components use explicit ports; Prisma is
encapsulated by Storage. Their typed contracts, transport helpers, and factory
wiring exist; UserManager and the authentication facade use real Storage.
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
Use `/register` to create an account, `/login` to sign in, and `/account` to see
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

## Teacher reproduction target

Stage 6 will package the application and database so a fresh checkout starts with
`docker compose up --build`, including migrations and repeatable demo seeding.
**That full-stack command is not available yet.** The current `compose.dev.yaml`
starts only the developer database; the application runs with pnpm as above.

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
src/components/application-api/ Authentication facade/HTTP adapters, contracts and mapping
src/components/user-manager/   Accounts, passwords, sessions and safe user lookup
src/ui/                       Browser forms and reusable presentation
src/infrastructure/composition/ Typed full/auth-only factory wiring and real auth assembly
src/infrastructure/security/  Injected Argon2id/token/clock helpers
src/components/storage/        PrismaStorage repositories and scoped keyset cursors
src/infrastructure/database/   Server-only Prisma PostgreSQL adapter
prisma/                        Schema, committed migrations, repeatable demo seed
scripts/check-boundaries.mjs   TypeScript AST dependency-policy checker
tests/unit/                    Configuration, composition, transport, boundary fixtures
tests/integration/             Real PostgreSQL repository and authentication verification
tests/e2e/                     Isolated production Chromium authentication journeys
docs/                          Architecture, sources, implementation plan, progress
compose.dev.yaml               Local PostgreSQL service
compose.test.yaml              Runner-owned disposable integration database
```

Business contracts/composition, Storage, UserManager, and authentication are
implemented; other social components follow the staged plan.
Keep code and traceability documentation synchronized as those layers are added.
