# Final conformance and submission audit

Date: 2026-11-29 (Europe/Paris). Checkout: `main`, primary repository
`D:/Codebase/MiniNet`, under the explicit user exception. Stage 10 passed parent
review and publication is authorized. No grading or external teacher execution is claimed.

## Assignment and course interpretation

- Assignment PDF p.1: five functions, explicit C&C and architecture/code traceability;
  a minimal interface is sufficient. Page 2 requests an architectural language and
  diagram, conforming prototype, 8-10 page report and 10-15 minute oral/demo.
- Course PDF p.2: provided/required interfaces and composition; its scanned diagrams
  were visually inspected. Page 9 distinguishes model, structure and behavior.
  EJB/CORBA and advanced assignment extensions do not impose extra technologies.
- French report follows the French sources; no language rule or student names are
  invented. Original PDFs are unchanged. Team choices are labelled in the report.

## Structural and source audit

`node scripts/audit-submission.mjs` checks the repository-specific ACME inventory,
attachment endpoints, Mermaid connector names, source/export synchronization,
local Markdown links, common credential patterns and environment-file inventory.
It is **not** an ACME parser, exhaustive secret detector or formal proof.

- Eight modeled elements, nineteen ports, eleven connectors and twenty-two unique
  resolved attachments; unchanged topology. Only PostManager receives FriendLookup.
  MessageService receives users/conversations/messages repositories, not friendship.
- Real factories are assembled by `composeApplication`. Thin HTTP routes enter
  ApplicationAPI; protected pages use its identity operation. Prisma/driver imports
  occur only in Storage/its private adapter; composition constructs that adapter.
- The validated session supplies each actor. Strict shapes reject caller, author,
  sender and conversation spoofing. Business components own domain/resource rules.
  Public DTOs/search whitelist safe fields; native SQL constraints reinforce integrity.
- No tracked `.env` or private-key/common provider-token pattern found. Committed
  demo/database credentials are intentional public local fixtures.
- Fixed stale docs presenting implemented paths as planned and optional profile/post
  operations as implemented. Architecture tables, traceability and descriptive ACME
  properties now distinguish actual operations from unimplemented extension contracts.
- Publishing sequence now uses actual actor/repository arguments. Both Mermaid
  sources rendered locally using 11.12.1; PNG/SVG exports visually inspected.

## Final execution evidence

| Check | Actual result |
|---|---|
| `pnpm lint`, `pnpm typecheck`, `pnpm format:check` | Passed |
| `pnpm test` | 189 tests passed across 9 files |
| `pnpm check:boundaries` | Passed across 58 source files |
| `pnpm test:integration` | 31 PostgreSQL tests; actual DB restart retained 59 users and domain counts/fingerprint |
| `pnpm test:compose` | Fresh-source/empty-volume startup, 7 Chromium journeys, repeat initialization, actual recreation and logout passed |
| `pnpm build` | Local production build passed; Docker production build passed |
| `node scripts/audit-submission.mjs` | Structural/source/link/credential-pattern/environment checks passed |
| `python scripts/build-report.py` | Nine-page PDF; all nine rendered pages visually inspected |

The integrated `tests/e2e/submission.spec.ts` registers/logs in three independent
browser contexts, adds a mutual friend, publishes through the UI, proves contact-only
visibility, exchanges private messages, denies an outsider's guessed history URL,
removes the friend, confirms messages remain available, and logs out. Focused tests
add all post kinds, pagination, mobile wrapping, safe text and HTTP security checks.

Docker writes a new Alice/Bob exchange and proves **both participants** reread its
message IDs/content after actual app/database recreation. Counts alone are not used
as readability evidence. Default config checks localhost:3000/no database port;
the disposable execution uses a unique project and free loopback port.

Ignored logs: `output/stage10-{lint,typecheck,format,unit,integration,compose-acceptance,local-build}.log`.
Integration/Docker/build summaries end with exit 0. Final Docker fixture/log project:
`mininet-compose-test-1d66a85a99764c74a99152f8db5ff884`; integration project:
`mininet-test-a591f6dd3a144287b78182765971d017`. Owned containers/networks/volumes
were removed. Normal caches and ignored QA/test artifacts remain. No developer DB
reset or unrelated cleanup occurred.

## Submission artifacts and limits

- [Nine-page report](../report/mininet-report.pdf), [editable sources/export guide](../report/README.md),
  [demo guide](../demo.md), [traceability](traceability.md), [ACME](mininet.acme).
  Export tooling is development-only, unrelated to teacher Docker prerequisites.
- No configured compatible ACME parser was executed; structural checks cannot
  establish parser acceptance, formal compatibility or security proofs.
- System tested: Windows Docker Desktop/Linux amd64, local Node 22.13.0 and Docker
  Node 22.23.5. ARM/native Linux/macOS host execution remains unverified. No other
  human is claimed to have rehearsed the instructions.
- Social features require JavaScript/explicit refresh; no realtime/uploads,
  notifications, profile editing or post deletion. These are scope limits.
- Repeated seed restores missing initial fixtures, including Alice/Bob friendship;
  it does not overwrite credentials or reset nonfixture data. Demo guide states this.
