# Stage 4: PostgreSQL persistence behind Storage

The implementation of the architectural `Storage.Repository` port lives in
`src/components/storage/prisma-storage.ts`. The private database adapter is
`src/infrastructure/database/prisma-client.ts`. No business component, HTTP route,
or browser module receives a Prisma client. The composition root still accepts
the framework-independent StoragePort; actual business factories arrive later.

## Tooling and generated client

Prisma CLI, client, and PostgreSQL adapter are pinned together at **7.10.1**.
Prisma 7 remains a supported release line and its API matches the project's
schema/migration/client approach; Prisma 8 has a different API and is not silently
mixed into this implementation. The pg driver is 8.23.1.

`prisma.config.ts` reads DATABASE_URL through dotenv, selects
`prisma/schema.prisma`, and defines migration/seed paths. The supported
`prisma-client-js` generator with `engineType = "client"` generates into the
installed `@prisma/client` package under ignored `node_modules/`. This keeps
generated code outside reviewed project source and retains the existing boundary
checker's known `@prisma/*` prohibition outside Storage. Run `pnpm db:generate`
after installing or changing the schema. No generated client is committed.

The adapter uses PrismaPg and a bounded pool. Creation and lifecycle ownership
are explicit: call `createDatabaseClient(url)` once for the owning server lifecycle,
construct `new PrismaStorage(client)`, and disconnect when that lifecycle ends.
Both modules retain the real `server-only` marker. Tests replace only that marker
with a no-op alias in Vitest; production imports remain protected.

## Relational model and integrity

`prisma/schema.prisma` defines six models: User, Session, Post, Friendship,
Conversation, and Message. The initial SQL migration is versioned under
`prisma/migrations/202611280001_initial/`; `migration_lock.toml` records PostgreSQL.
Applying committed migrations is the reproduction path; do not use db push as
migration history or edit a migration after it has been shared/applied.

- User email and username are trimmed/lowercase, unique, and checked by SQL.
  Usernames use 3-40 lowercase ASCII letters/digits/underscores; display names
  are nonblank and at most 80 characters. Emails are at most 254 characters.
  Domain-level account/password validation remains UserManager's responsibility.
- User rows contain Argon2id hashes, never plaintext passwords. The SQL backstop
  rejects hashes without the Argon2id prefix; it is not a password-policy verifier.
- Sessions reference users and contain unique 64-character lowercase hex token
  hashes. User/expiry indexes support lookup and cleanup. Revoke deletes the row
  idempotently; cleanup deletes expired rows. UserManager must still reject expiry
  on every session validation, independently of whether cleanup has run.
- Post kind/content constraints distinguish nonblank text from HTTP(S) image/link
  references. Text/captions are at most 500 characters and URLs 2048. The database
  URL check is a backstop; detailed URL validation remains PostManager's job.
- Friendship uses a composite canonical UUID-pair primary key. Conversation uses
  one unique canonical participant pair. SQL compares UUID values, not locale
  strings, and CHECK constraints require low < high, rejecting self/reversed pairs.
  The adapter validates UUID syntax and lowercases it before JavaScript ordering.
- Messages reference a sender and conversation, contain nonblank text of at most
  2000 characters, and have a trigger that rejects a sender outside the pair.
  This enforces stored-data integrity, not authentication of a caller. MessageService
  must still authenticate actors and authorize all reads/writes.
- A conversation's participant pair is immutable through a SQL trigger, so changing
  it cannot invalidate the membership of messages already stored in that conversation.
- Foreign keys prevent orphans; deleting a user/conversation cascades dependent
  data. Repository ports do not expose account/conversation deletion in this stage.
  Do not interpret internal SQL capabilities as public application operations.

Custom CHECK constraints and the participant trigger are intentionally present in
the migration SQL because Prisma's schema language does not represent them. Review
and retain them when adding later migrations. Domain/error handling tests exercise
these backstops independently of the repository's normal input shape.

## Atomic writes and concurrency

Friendship creation uses a parameterized native INSERT ... ON CONFLICT DO NOTHING
against the canonical pair key, then reads the single persisted relationship.
Concurrent reversed-pair calls resolve to the same row. The method does not catch
a uniqueness exception inside an already aborted PostgreSQL transaction.

`conversations.createWithFirstMessage` runs a short Prisma transaction: native
INSERT ... ON CONFLICT DO UPDATE resolves/locks the canonical conversation and
returns its identity, then the message is inserted. A failed message rolls back
both new conversation creation and an existing conversation's timestamp update.
Concurrent first messages retain one conversation and all successful messages.
`messages.create` inserts and updates the conversation timestamp in one transaction.
All raw SQL uses Prisma tagged parameters, with explicit UUID casts.

Repositories map expected Prisma/driver errors to shared DomainError codes.
Uniqueness becomes CONFLICT, missing updates become NOT_FOUND, and known input/
foreign-key/CHECK failures become VALIDATION_ERROR. Prisma 7's pg adapter reports
some CHECK/trigger failures as P2039 with SQLSTATE metadata; mapping reads structured
codes rather than parsing/logging SQL messages. Unexpected failures become a generic
UNEXPECTED_ERROR. Raw SQL, connection URLs, and Prisma diagnostics do not cross ports.

## Keyset pagination

Feed queries accept eligible author IDs, use newest `(createdAt, id)` first, and
restrict every database query to those IDs. Message pages restrict every query
to one conversation and return oldest `(createdAt, id)` first. Both request at
most limit + 1 rows (limits 1-50) and emit the next cursor from the last **returned**
row, so the lookahead row is not skipped. Tests cover both timestamp changes and
ties at page boundaries.

The cursor is versioned base64url JSON containing ID, exact millisecond timestamp,
and a SHA-256 dataset-scope hash (normalized author set or conversation ID). Decode
rejects malformed encoding/version/date/UUID/size/scope, and the repository confirms
that its anchor row still exists in the eligible dataset with that timestamp.
Changing the friend set or deleting an anchor requires restarting pagination.

Scope hashes are not signatures and cursors are not authorization tokens. A caller
may choose a position within an allowed dataset; the repository always applies the
server-supplied eligible authors/conversation filter. Authentication and conversation
read permissions still belong to later business services. Pagination is a live
view, not a repeatable snapshot across concurrent inserts/deletions.

## Seed and isolated verification

`pnpm db:seed` runs `prisma/seed.ts` with Node's react-server condition so the
server-only database adapter can be used by a server-side CLI. The reusable seed
function is in `prisma/demo-data.ts`; fixed reserved demo IDs and upserts make it
repeatable without resetting tables or replacing an existing account password.
It seeds three fake accounts, a friendship, three post kinds, and a private message.
Argon2id uses `@node-rs/argon2` 2.2.2 with platform prebuilt binaries; the password is
documented for local demo use in the root README, never printed in seed logs.
The image points to `http://localhost:3000/icon.svg`, an existing local asset; change
the reference if demonstrating on another origin. No sessions are seeded.

`pnpm test:integration` owns a fresh random Compose project and test database,
publishes PostgreSQL on a dynamic localhost port, generates the client, applies
the initial migration to the empty database, checks migration status, runs the
real seed CLI twice, and executes repository tests. The test suite independently
checks the database name and connection identity. It never truncates/resets a
developer database. Cleanup verifies the owned project's container label/database
before removing only that project's disposable container/volume.

After tests, the runner compares persisted data before and after a real database
container restart. Dynamic host port bindings are re-resolved after restart.
This is separate from the integration test that opens a fresh client connection.
Run Docker Desktop/Linux containers first; first use needs image/network access.
Failure must be reported as a failure, not silently skipped when Docker is absent.

## Primary references

- [Prisma 7 PostgreSQL setup](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql)
- [Prisma 7 generators](https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators)
- [Prisma 7 transactions](https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions)
- [Prisma release status](https://www.prisma.io/docs/orm/release-status)
- Installed package metadata/API declarations for exact pinned versions.
