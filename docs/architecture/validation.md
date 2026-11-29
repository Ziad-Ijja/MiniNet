# Architecture baseline verification

Reviewed: 2026-11-28 (Europe/Paris), Stage 1, primary checkout on `main`.

Current final verification (2026-11-29): see [Stage 10 audit](final-audit.md).
Stages 1-9 below are historical evidence. Stage 10 passed 189 unit tests,
31 PostgreSQL tests, seven production-container Chromium journeys, lint,
typecheck, formatting, 58-file boundaries, production builds and clean-volume/
recreation checks. Both Mermaid diagrams now have visually inspected renders;
the nine-page report was rendered/inspected. The earlier unrendered-diagram
limitation is resolved. ACME parser and alternative-host limitations remain.

## Source and syntax review

- Original [assignment](../references/Projet%20ASA%202026-%20MiniNet.pdf), PDF
  pages 1-2: five functions, explicit C&C description, prototype conformance, and
  traceability. Component names, connector examples, technologies, and advanced
  extensions are not additional mandatory features.
- Supplied `Oussalah_cours.pdf` report, PDF pages 6-8 (printed pages 4-6), sections
  3.3-3.4: topology and original ACME model. The corrected model preserves its
  six core components plus two boundary/infrastructure elements and all links.
- [CMU Acme/Armani BNF](https://www.cs.cmu.edu/~acme/html/ArmaniParser.html),
  linked as Acme version 2.0 BNF by the CMU documentation index: syntax review
  covered SystemDeclaration, ComponentDeclaration, PortDeclaration,
  ConnectorDeclaration, RoleDeclaration, AttachmentsDeclaration, and string
  PropertyDeclaration. The standalone model uses these simple forms with explicit
  roles and semicolon-terminated declarations.
- [CMU Acme overview](https://www.cs.cmu.edu/~acme/docs/language_overview.html):
  properties annotate structural elements; tools must interpret their meaning.
  Direction/operation annotations therefore do not prove interface compatibility.

The report's compact comma-separated Roles notation was replaced with explicit
Role declarations compatible with the selected BNF. No reusable connector type,
behavioral theorem, or generated implementation is claimed.

## Checks performed

- `Get-Command acme,acmecheck,AcmeStudio,java -ErrorAction SilentlyContinue`:
  Java found; no ACME checker/AcmeStudio command found under these names.
- Repository file inventory: no configured ACME parser, parser dependency, or
  existing checker supplied. No official ACME parser was downloaded or executed.
- Python structural checks over `mininet.acme`: balanced blocks/string literals,
  eight uniquely named components (six core, two boundaries), declared ports,
  eleven uniquely named connectors, four connector-family annotations, twenty-two
  declared roles and twenty-two unique attachments.
- Endpoint checks: every attachment references a declared component port and
  connector role; every role is attached exactly once; connector requests use
  required ports and responses attach to provided ports under the design's
  conventions. No dangling required port remains.
- Cross-document comparison: all attachment endpoints match README section 4 and
  the MiniNet skill's eleven attachment pairs; topology Mermaid links match the
  same eleven connector instances, including PostManager -> FriendManager lookup.
- Operation checks: service-port operation lists match the architecture table;
  UserServices includes logout/searchUsers and Repository describes domain areas.
- Documentation checks: five planned requirement rows, explicit future code/test
  evidence, synchronized stage status, balanced Markdown fences, local link
  resolution, and `git diff --check`.

These structural checks were run with Python from the primary checkout using
standard-library text/block parsing. They are consistency checks tailored to this
model, not an ACME language parser or an implementation test suite.

## Explicit limitations

- **ACME parser validation: not performed.** Reference review and structural checks
  do not establish acceptance by AcmeStudio, AcmeLib, or another ACME parser.
  Run an actual compatible parser when tooling is available and record its name,
  version, command, and result before claiming parser validation.
- Mermaid topology and sequence sources were checked structurally, but not
  rendered during Stage 1. They remain editable sources; inspect their rendered
  readability before final presentation/report export.
- At the Stage 1 review, no application code or tests existed. Stage 2 subsequently
  added the runnable landing page and environment configuration tests. Stage 3 adds
  typed business/repository contracts, transport helpers, composition wiring, and
  source-boundary checks. Stage 4 adds schema/migration, typed Prisma repositories,
  safe mappings, transaction/cursor integration tests, repeatable seed, and actual
  isolated database restart evidence. Stage 5 adds the real EF-01 authentication
  journey, production HTTP security/app restart checks, and Chromium coverage.
  Social journeys remain planned in [traceability.md](traceability.md).
- No npm/pnpm checks, build, Docker startup, runtime security checks, or database
  integration tests apply at this documentation-only stage.

Stage 1 permits an explicitly recorded parser-validation limitation. Its completed
gate establishes a coherent design and planned evidence, not a functional social
prototype. Later implementation evidence is recorded in `docs/PROGRESS.md`.

## Stage 6 production packaging verification (2026-11-29)

- Docker Engine 29.9.3 / Compose 5.7.1 on Windows, Linux amd64 containers.
  Node 22.23.5 Bookworm slim image tag/digest was verified against the registry;
  PostgreSQL reuses the existing pinned 17.12 image. Linux native Argon2 hashing
  and Prisma adapter runtime succeeded through real registration/login.
- `pnpm test:compose` exited 0 on the final source. Its clean source fixture had
  no developer `.env`, host dependencies/build output, Git metadata or worktrees.
  Default config checked localhost:3000 and no published database port; actual
  startup used the same default Compose file and `docker compose up --build`
  with a unique project and free localhost port to isolate test state.
- Production build, empty-volume migration/seed, healthy HTTP/database services,
  seeded login, guest denial, cross-origin denial, safe DTOs and Secure/HttpOnly/Lax
  cookies passed. All three existing Chromium journeys passed against the container.
- Explicitly reran initialization without changing row counts/user identity
  fingerprint, then recreated both app and database containers while retaining
  the volume. New container IDs, unchanged data snapshot, same valid session and
  subsequent logout revocation were checked. The verified owned project/volume
  were removed; no developer database was reset.
- `pnpm lint`, `pnpm check:boundaries` (36 source files), `pnpm typecheck`,
  `pnpm format:check`, `pnpm test` (109/109), and the normal local `pnpm build`
  passed. Docker-only standalone output leaves the local production workflow
  supported. Previous Stage 5's separate 15 DB integration tests were not
  redundantly rerun; this stage verified actual migrations/browser/runtime inside
  the production images instead.
- Initial packaging assumed a `public/` folder; the build correctly failed because
  assets live in `app/`, and the unnecessary copy was removed. An initial passing
  runtime exposed pnpm dependency-reconciliation permission warnings; initialization
  now invokes installed Prisma CLI files directly, and final acceptance passed
  without those warnings. These corrected attempts are not hidden as successes.
- Ignored evidence: `output/stage6-compose-acceptance.log` ends
  `FINAL_COMPOSE_EXIT_CODE=0`, with full owned-project log
  `output/mininet-compose-test-adb32adc08e04555a44155e74039e17a.log`.
  Fresh source snapshots and normal Docker image/build caches remain available;
  they are not tracked deliverables. ARM/native Linux/macOS-host execution was
  not tested. ACME parser and architecture-diagram limitations above remain.

## Stage 7 friend management verification (2026-11-29)

- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm check:boundaries`
  (43 source files), `pnpm test` (128/128), and local `pnpm build` passed.
- `pnpm test:integration` passed 21 tests in the runner's fresh owned PostgreSQL
  database: 11 existing Storage, four authentication and six friend tests. Tests
  cover concurrent reversed adds resolving one pair, mutual/idempotent removal,
  unrelated-pair isolation, invalid/missing/self targets, strict caller input,
  revoked/guest denial, public-only search and a real 22-match query limited to
  the first 20. Actual database restart retained 52 users and domain counts.
- `pnpm test:compose` passed on production Linux amd64 containers. The four
  Chromium journeys include all existing auth tests plus two independent browser
  accounts proving add/remove in both directions, fresh friend reads, forged
  caller/self/cross-origin denial, public DTOs, empty search and 375px no-overflow.
  Desktop/mobile friends screenshots were inspected. Normal local production
  build remains supported.
- Fresh-source/empty-volume startup, real migration/seed/native hashing, repeated
  initialization and new-container data/session persistence/revocation all passed.
  Test tooling now describes all Chromium journeys without a fixed count in its
  console message. No developer database was reset; both isolated projects and
  their owned volumes/networks were removed. Image caches/ignored evidence remain.
- Ignored evidence: `output/stage7-integration.log` ends
  `FINAL_INTEGRATION_EXIT_CODE=0`; `output/stage7-compose-acceptance.log` ends
  `FINAL_COMPOSE_EXIT_CODE=0`. Full Docker log uses project
  `mininet-compose-test-2046a4c7a1874f268331d0a8dcdd507c`.
- No new schema/migration, architecture ports/connectors or dependency versions
  were introduced. ACME/diagram and non-amd64/non-Windows-host limitations remain.
  Posts/feed and messaging are not implemented by this stage.

## Stage 8 publications/feed verification (2026-11-29)

- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, boundary scan (50 source
  files), `pnpm test` (167/167), local production build and diff checks passed.
- `pnpm test:integration` passed 26 real PostgreSQL tests: existing 21 plus five
  post/feed cases. They verify all kinds, safe authors, invalid writes, own/unrelated
  exclusion, tied timestamp/UUID keyset ordering, bounded pages, fresh friendship
  lookup, cursor-scope invalidation after removal, and session/author spoof denial.
  Actual database restart retained 56 users and unchanged domain counts/fingerprint.
- Production Docker acceptance passed with all five Chromium journeys, including
  A publishing three kinds, friend B reading/paginating, unrelated C excluded,
  literal script text rendered safely, safe links, self-feed exclusion and revoked
  feed membership. Desktop/mobile screenshots were visually inspected; 375px
  overflow check passed. Login now lands on `/feed`; previous auth tests retain
  their account-page/cookie/no-JS coverage through explicit account navigation.
- The final Docker run followed a landing-copy correction and screenshot focus
  normalization. It rebuilt current source and passed fresh-volume startup,
  migrations/native dependencies, repeat seed, app/DB recreation, unchanged state,
  retained session, and logout revocation. No implementation acceptance failed.
- The initial integration attempt could not reach Docker's absent engine pipe.
  Normal `docker desktop start` recovered it; inspection confirmed the failed
  random project had no containers/volumes. No reset/prune/WSL shutdown was used.
- Ignored evidence: `output/stage8-integration.log` ends
  `FINAL_INTEGRATION_EXIT_CODE=0`; `output/stage8-compose-acceptance.log` ends
  `FINAL_COMPOSE_EXIT_CODE=0`; local build log ends `FINAL_BUILD_EXIT_CODE=0`.
  Final Docker project: `mininet-compose-test-fffb8955b59844459e0e3dd7b9928fd0`;
  isolated DB project: `mininet-test-403b47845615465eb59e790e6e7e18bc`.
- Owned containers/networks/volumes were removed, leaving normal image caches and
  ignored source/log/screenshot artifacts. No developer database was reset. The
  existing rules/PDFs/ADL/ports/schema/migrations/lockfile remain unchanged; new
  partial PostRequests does not introduce an architectural component or port.
  MessageService, full-prototype final audit, ACME parser/diagram rendering and
  ARM/macOS/native Linux host execution remain separate, unverified gates.

## Stage 9 messaging verification - 2026-11-29

- Primary `main` checkout under the explicit workflow exception; uncommitted and
  unpushed for parent review. All six runtime components are real implementations.
- Passed lint, typecheck, formatting, 58-file import boundaries, 189 unit tests,
  31 isolated PostgreSQL tests and local production build. Message tests exercise
  canonical concurrent first sends, participant-only history, bounded/tied scoped
  pages, invalid-input atomicity and continued access after friendship removal.
- Production Docker acceptance passed all six Chromium journeys, including
  two-account exchange, third-account read denial and rejected conversation/sender
  spoofing, safe text, reload, pagination and mobile overflow. Screenshot layouts
  were inspected. Existing authentication/friend/feed regressions still pass.
- Real PostgreSQL restart retained 59 users and unchanged domain counts/fingerprint.
  Docker recreation retained sessions and both participants reread their newly
  exchanged messages by exact ID/content; repeat initialization and logout passed.
- Acceptance-harness fixes: close host HTTP connections across synchronous child
  processes, use the actual demo username bob_demo. Two early runs failed in the
  new harness checks after successful browser tests; corrected and strengthened
  final acceptance passed. No failed run is presented as successful evidence.
- Ignored evidence: `output/stage9-integration.log` (FINAL_INTEGRATION_EXIT_CODE=0),
  `output/stage9-compose-acceptance.log` (FINAL_COMPOSE_EXIT_CODE=0) and
  `output/stage9-local-build.log` (FINAL_BUILD_EXIT_CODE=0). Final Docker fixture:
  `mininet-compose-test-e57a0ad3e6e4476eb720486ea8b6376d`.
- Owned disposable containers/networks/volumes removed; caches/ignored artifacts
  remain. Rules/PDFs/ADL/shared contracts/schema/migrations/lockfile unchanged.
  Full submission audit/report/demo, ACME parsing/diagram rendering and alternative
  host runtime verification remain separate Stage 10 or explicitly open checks.
