"""Build the nine-page submission PDF from its editable Markdown source.

Development-only dependency: reportlab and pypdf (not needed for teacher startup).
Run from the repository root: python scripts/build-report.py
"""

from html import escape
from pathlib import Path
import re

from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle, Image,
)


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "docs/report/mininet-report.md"
OUTPUT = ROOT / "docs/report/mininet-report.pdf"
WIDTH = A4[0] - 112
styles = getSampleStyleSheet()
styles.add(ParagraphStyle("Body", fontName="Helvetica", fontSize=10.5, leading=14.4,
                          spaceAfter=9, textColor=colors.HexColor("#233044")))
styles.add(ParagraphStyle("Chapter", fontName="Helvetica-Bold", fontSize=21,
                          leading=25, spaceAfter=18, textColor=colors.HexColor("#172338")))
styles.add(ParagraphStyle("Sub", fontName="Helvetica-Bold", fontSize=12,
                          leading=16, spaceBefore=9, spaceAfter=8,
                          textColor=colors.HexColor("#a53655")))
styles.add(ParagraphStyle("Cell", parent=styles["Body"], fontSize=8.6, leading=11.5,
                          spaceAfter=0, alignment=TA_LEFT))
styles.add(ParagraphStyle("CodeBlock", fontName="Courier", fontSize=8.6, leading=12,
                          backColor=colors.HexColor("#f5f1f3"), borderPadding=8,
                          spaceBefore=5, spaceAfter=12))


def inline(value):
    safe = escape(value)
    return re.sub(r"`([^`]+)`", r'<font name="Courier" size="9">\1</font>', safe)


def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#ded5db"))
    canvas.line(56, 46, A4[0] - 56, 46)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#697182"))
    canvas.drawString(56, 32, "MiniNet | ASA | Architecture à composants et connecteurs")
    canvas.drawRightString(A4[0] - 56, 32, f"{doc.page} / 9")
    canvas.setFillColor(colors.HexColor("#a53655"))
    canvas.rect(56, A4[1] - 39, 28, 3, fill=1, stroke=0)
    canvas.restoreState()


def parse_page(text):
    result = []
    lines = text.strip().splitlines()
    index = 0
    while index < len(lines):
        line = lines[index].strip()
        if not line:
            index += 1
            continue
        if line.startswith("```"):
            code = []
            index += 1
            while index < len(lines) and not lines[index].startswith("```"):
                code.append(escape(lines[index]).replace(" ", "&nbsp;"))
                index += 1
            result.append(Paragraph("<br/>".join(code), styles["CodeBlock"]))
        elif line.startswith("|"):
            rows = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                cells = lines[index].strip().strip("|").split("|")
                if not all(re.fullmatch(r"\s*:?-+:?\s*", cell) for cell in cells):
                    rows.append([Paragraph(inline(cell.strip()), styles["Cell"]) for cell in cells])
                index += 1
            columns = len(rows[0])
            fractions = {3: [0.22, 0.34, 0.44], 2: [0.40, 0.60]}.get(columns, [1 / columns] * columns)
            table = Table(rows, colWidths=[WIDTH * item for item in fractions], hAlign="LEFT")
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eee8ed")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#faf8fa")]),
                ("LINEBELOW", (0, 0), (-1, 0), 0.6, colors.HexColor("#a53655")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]))
            result.extend([table, Spacer(1, 13)])
            continue
        elif line.startswith("!["):
            match = re.fullmatch(r"!\[([^]]*)\]\(([^)]+)\)", line)
            image = Image(str((SOURCE.parent / match.group(2)).resolve()))
            max_height = 390 if "components" in match.group(2) else 355
            scale = min(WIDTH / image.imageWidth, max_height / image.imageHeight)
            image.drawWidth = image.imageWidth * scale
            image.drawHeight = image.imageHeight * scale
            result.extend([image, Spacer(1, 7), Paragraph(inline(match.group(1)), styles["Cell"]), Spacer(1, 13)])
        elif line.startswith("# "):
            result.append(Paragraph(inline(line[2:]), styles["Chapter"]))
        elif line.startswith("## "):
            result.append(Paragraph(inline(line[3:]), styles["Sub"]))
        elif line.startswith("### "):
            result.append(Paragraph(inline(line[4:]), styles["Sub"]))
        else:
            paragraph = [line]
            while index + 1 < len(lines) and lines[index + 1].strip() and not lines[index + 1].startswith(("#", "|", "![", "```")):
                index += 1
                paragraph.append(lines[index].strip())
            result.append(Paragraph(inline(" ".join(paragraph)), styles["Body"]))
        index += 1
    return result


pages = SOURCE.read_text(encoding="utf-8").split("<!-- page -->")
assert len(pages) == 9, "The reviewed report has nine explicit sections/pages."
story = []
for index, text in enumerate(pages):
    if index:
        story.append(PageBreak())
    story.extend(parse_page(text))
document = SimpleDocTemplate(str(OUTPUT), pagesize=A4, leftMargin=56, rightMargin=56,
                             topMargin=58, bottomMargin=60, title="MiniNet - Architecture à composants et connecteurs",
                             author="Équipe MiniNet", subject="Projet ASA - ALMA M2 2025/2026")
document.build(story, onFirstPage=footer, onLaterPages=footer)
reader = PdfReader(OUTPUT)
assert len(reader.pages) == 9, f"Layout overflow: expected 9 pages, got {len(reader.pages)}."
print(f"Built {OUTPUT.relative_to(ROOT)}: {len(reader.pages)} pages.")
