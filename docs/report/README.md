# Architecture report and editable sources

- [French report, nine pages](mininet-report.pdf).
- [Editable Markdown source](mininet-report.md).
- [10-15 minute demo guide](../demo.md).
- [Detailed architecture and editable Mermaid blocks](../architecture/README.md).
- [ACME model](../architecture/mininet.acme) and [traceability](../architecture/traceability.md).

The source PDFs under `docs/references/` are unchanged. The report/exported
diagrams are intentional tracked submission deliverables; reference extractions,
rendered QA pages and tool downloads stay in ignored `output/`.

The report and its editable source document the submitted state as of 2026-11-29.
Their test tooling and results are historical; automated test suites were removed
from the prototype on 2026-12-06 at the user's request.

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

## Architecture diagrams

Edit the Mermaid sources in `docs/architecture/README.md`. The checked-in `.mmd`,
SVG, and PNG files are presentation exports. Diagram rendering tools are not part
of the prototype dependencies. Rendering does not validate the ACME model; the
parser limitation remains explicit in the report and validation record.
