// Development-only export. Supply a local mermaid.min.js from Mermaid 11.12.1.
// Example installation is documented in docs/report/README.md; never runs on startup.
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const script = process.argv[2];
if (!script)
  throw new Error("Pass the local path to Mermaid 11.12.1 mermaid.min.js.");
const source = await fs.readFile("docs/architecture/README.md", "utf8");
const blocks = [...source.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)];
if (blocks.length !== 2)
  throw new Error("Expected the two reviewed architecture diagrams.");
const destination = "docs/architecture/diagrams";
await fs.mkdir(destination, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1800, height: 1600 },
    deviceScaleFactor: 2,
  });
  await page.setContent(
    '<html><body style="margin:0;background:white"><main id="diagram"></main></body></html>',
  );
  await page.addScriptTag({ path: path.resolve(script) });
  await page.evaluate(() =>
    window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "neutral",
      fontFamily: "Arial",
      flowchart: { htmlLabels: false },
      sequence: { useMaxWidth: false },
    }),
  );
  for (const [index, name] of ["components", "publish-sequence"].entries()) {
    const text = blocks[index][1].trim() + "\n";
    await fs.writeFile(`${destination}/${name}.mmd`, text);
    const svg = await page.evaluate(
      async ({ text, index }) => {
        const rendered = await window.mermaid.render(`mininet-${index}`, text);
        document.querySelector("#diagram").innerHTML = rendered.svg;
        const element = document.querySelector("#diagram svg");
        const box = element.viewBox.baseVal;
        element.style.maxWidth = "none";
        element.style.width = `${box.width}px`;
        element.style.height = `${box.height}px`;
        return element.outerHTML;
      },
      { text, index },
    );
    await fs.writeFile(`${destination}/${name}.svg`, svg);
    await page
      .locator("#diagram svg")
      .screenshot({ path: `${destination}/${name}.png` });
    console.log(`Rendered ${name} from the reviewed Mermaid source.`);
  }
} finally {
  await browser.close();
}
