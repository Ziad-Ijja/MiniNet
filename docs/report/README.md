# Architecture report and editable sources

- [French report, nine pages](mininet-report.pdf).
- [Editable Markdown source](mininet-report.md).
- [10-15 minute demo guide](../demo.md).
- [Detailed architecture and editable Mermaid blocks](../architecture/README.md).
- [ACME model](../architecture/mininet.acme) and [traceability](../architecture/traceability.md).

The source PDFs under `docs/references/` are unchanged. The report/exported
diagrams are intentional tracked submission deliverables; reference extractions,
rendered QA pages, tool downloads and test logs stay in ignored `output/`.

## Regenerate the report (development only)

These tools are **not** prerequisites for the teacher's Docker application startup.
Use Python 3 with `reportlab` and `pypdf`, then from the repository root:

```sh
python scripts/build-report.py
pdftoppm -scale-to 1500 -png docs/report/mininet-report.pdf output/stage10/report
```

The script checks that the export contains nine pages. Inspect the PNG pages after
editing; a page count alone cannot establish readable layout. Fonts use PDF's
standard Helvetica/Courier with French accents, without downloading remote fonts.

## Regenerate diagrams after changing the architecture

The authoritative editable Mermaid blocks are in `docs/architecture/README.md`.
`scripts/render-architecture.mjs` extracts both blocks and renders matching `.mmd`,
SVG and PNG exports under `docs/architecture/diagrams/`, using Playwright Chromium
and a local Mermaid **11.12.1** browser bundle. It never accesses a remote renderer.

One preparation method, from the repository root (requires Node/pnpm/npm and tar):

```sh
pnpm exec playwright install chromium
mkdir -p output/stage10/mermaid
npm pack mermaid@11.12.1 --pack-destination output/stage10
tar -xf output/stage10/mermaid-11.12.1.tgz -C output/stage10/mermaid
node scripts/render-architecture.mjs output/stage10/mermaid/package/dist/mermaid.min.js
python scripts/build-report.py
```

On PowerShell, replace `mkdir -p` with
`New-Item -ItemType Directory -Force output/stage10/mermaid`. The temporary Mermaid
package is outside the application dependency graph and does not alter its lockfile.
Inspect both SVG/PNG diagrams and the rebuilt PDF. Rendering is not ACME validation;
the parser limitation remains explicit in the report and validation record.
