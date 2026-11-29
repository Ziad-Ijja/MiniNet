# Architecture baseline verification

Reviewed: 2026-11-28 (Europe/Paris), Stage 1, primary checkout on `main`.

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
