# MiniNet

A university architecture project: a small social network built as a modular
monolith with explicit components and connectors.

**Current scope:** Stage 1 architecture documentation, Stage 2 application
foundation, and Stage 3 contracts/composition/boundary checks. The landing page runs; accounts, posts, friends, and messages are not
implemented yet. See [progress](docs/PROGRESS.md) and the
[implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery status.

## Architecture

The six logical server components are ApplicationAPI, UserManager, PostManager,
FriendManager, MessageService, and Storage. HTTP route adapters and their facade
belong to ApplicationAPI. Business components use explicit ports, and Prisma will
be encapsulated by Storage. Their typed contracts, transport helpers, and factory
wiring exist; actual business implementations are planned for later stages.
There are no placeholder successful service implementations.

Read the [architecture baseline](docs/architecture/README.md),
[ACME model](docs/architecture/mininet.acme),
[traceability matrix](docs/architecture/traceability.md), and
[original course/assignment references](docs/references/README.md).
The [Stage 3 contract guide](docs/architecture/contracts.md) explains identity,
internal session issuance versus public DTOs, repository guarantees, and checker limits.
Agents must read [AGENTS.md](AGENTS.md) before working.

## Developer prerequisites

- Node.js 22 LTS: `.nvmrc` pins **22.23.5**. The manifest also permits Node
  `^22.13.0 || ^24.0.0`; the initial local checks use Node 22.13.0.
- pnpm **12.15.0**, matching `packageManager` in `package.json`.
- Docker with Compose, running Linux containers, for the local PostgreSQL service.
- Internet access for the initial dependency/image downloads.

Versions are pinned in `package.json` and `pnpm-lock.yaml`: Next.js 16.4.6,
React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Zod 4.6.7, and Vitest 5.1.2.
The local database is PostgreSQL 17.12 Alpine, pinned by image digest in Compose.
Prisma is added with persistence implementation in Stage 4.

If pnpm is not installed, install the pinned version using your normal Node setup:

```sh
npm install --global pnpm@12.15.0
```

## Local setup

From the repository root:

```sh
pnpm install --frozen-lockfile
```

Copy `.env.example` to `.env`:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```sh
# macOS / Linux
cp .env.example .env
```

These are local demo defaults, not deployment credentials. Keep `.env` out of Git.
The server validates that `DATABASE_URL` is a PostgreSQL URL at startup without
including credentials in configuration errors. No database connection is made
by the landing page.

Start the developer database and application:

```sh
pnpm db:up
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The page uses local fonts and assets,
so building or rendering it does not fetch fonts/images from an external service.
The landing page can run without the database container, but `.env` is still
required for server environment validation.

Stop the development server with Ctrl+C. Stop PostgreSQL while retaining its data:

```sh
pnpm db:down
```

For concurrent worktrees, choose a different `COMPOSE_PROJECT_NAME` and
`POSTGRES_PORT` in each checkout's `.env`, update the `DATABASE_URL` port to match,
and use a different application port, for example `pnpm dev --port 3001`.
The database is published only on localhost. Do not change database credentials
on an existing volume expecting the database to reinitialize automatically.

## Checks and production build

```sh
pnpm lint
pnpm check:boundaries
pnpm typecheck
pnpm format:check
pnpm test
pnpm build
pnpm start
```

`typecheck` first generates Next.js route types, so it works on a fresh checkout.
`test` exercises environment validation, import-boundary negative fixtures,
composition wiring, DTO/error mapping, and pagination limits, not unimplemented
social features. `pnpm test:watch` starts Vitest in watch mode; `pnpm format` formats
code/configuration. Reviewed source documentation is excluded from bulk formatting.
Build and type generation share `.next` output: run those commands sequentially.

To inspect the developer database:

```sh
docker compose -f compose.dev.yaml ps
docker compose -f compose.dev.yaml logs db
```

The database has no application schema yet. Migration/seed commands and demo
accounts will be documented when implemented; no credentials for real accounts
are included here.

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
```

## Repository layout

```text
app/                           Next.js pages, root layout, and styles
src/infrastructure/config/     Validated server-only environment access
src/architecture/              Shared domain, internal records, errors, service/repository ports
src/components/application-api/ Facade/transport contracts and pure mapping helpers
src/infrastructure/composition/ Typed factory wiring, no default service implementations
scripts/check-boundaries.mjs   TypeScript AST dependency-policy checker
tests/unit/                    Configuration, composition, transport, boundary fixtures
docs/                          Architecture, sources, implementation plan, progress
compose.dev.yaml               Local PostgreSQL service
```

Business contracts/composition are implemented; database schema and repositories
begin in Stage 4. Keep the code and traceability documentation synchronized as
those layers are implemented.
