// Repository-specific consistency checks. This is NOT an ACME parser or proof.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const read = (file) => fs.readFileSync(file, "utf8");
const model = read("docs/architecture/mininet.acme");
const declarations = (kind) =>
  [...model.matchAll(new RegExp(`\\b${kind}\\s+(\\w+)\\s*=`, "g"))].map(
    (match) => match[1],
  );
assert.equal(declarations("Component").length, 8);
assert.equal(declarations("Port").length, 19);
assert.equal(declarations("Connector").length, 11);
assert.equal([...model.matchAll(/\bRole\s+\w+;/g)].length, 22);
const attachments = [...model.matchAll(/(\w+)\.(\w+)\s+to\s+(\w+)\.(\w+);/g)];
assert.equal(attachments.length, 22);
assert.equal(new Set(attachments.map((item) => item[0])).size, 22);
assert.equal(
  new Set(attachments.map((item) => `${item[3]}.${item[4]}`)).size,
  22,
);

function block(kind, name) {
  const start = model.indexOf(`${kind} ${name} = {`);
  assert.ok(start >= 0);
  let depth = 1;
  let quoted = false;
  let escaped = false;
  const opening = model.indexOf("{", start);
  for (let index = opening + 1; index < model.length; index++) {
    const char = model[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (quoted && char === "\\") {
      escaped = true;
      continue;
    }
    if (char === '"') quoted = !quoted;
    if (quoted) continue;
    if (char === "{") depth++;
    if (char === "}" && --depth === 0) return model.slice(opening + 1, index);
  }
  throw new Error(`Unclosed ${kind} ${name}`);
}
for (const [, component, port, connector, role] of attachments) {
  assert.match(
    block("Component", component),
    new RegExp(`\\bPort ${port}\\s*=`),
  );
  assert.match(block("Connector", connector), new RegExp(`\\bRole ${role};`));
}
const architecture = read("docs/architecture/README.md");
const blocks = [...architecture.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)];
assert.equal(blocks.length, 2);
for (const [index, name] of ["components", "publish-sequence"].entries()) {
  const base = `docs/architecture/diagrams/${name}`;
  assert.equal(read(`${base}.mmd`).trim(), blocks[index][1].trim());
  for (const extension of ["svg", "png"])
    assert.ok(fs.statSync(`${base}.${extension}`).size > 500);
}
assert.deepEqual(
  [...blocks[0][1].matchAll(/-->\|(\w+)\|/g)].map((match) => match[1]).sort(),
  declarations("Connector").sort(),
);
for (const [component, port, target, role] of [
  ["PostManager", "FriendLookup", "FriendLookupCall", "caller"],
  ["FriendManager", "FriendLookup", "FriendLookupCall", "callee"],
])
  assert.ok(
    attachments.some(
      (item) =>
        item[1] === component &&
        item[2] === port &&
        item[3] === target &&
        item[4] === role,
    ),
  );
assert.ok(
  !attachments.some(
    (item) => item[1] === "MessageService" && item[3] === "FriendLookupCall",
  ),
);

const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);
const docs = files.filter(
  (file) =>
    file.endsWith(".md") && (file.startsWith("docs/") || file === "README.md"),
);
let links = 0;
for (const file of docs) {
  const content = read(file).replace(/```[\s\S]*?```/g, "");
  for (const [, raw] of content.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(raw)) continue;
    const target = decodeURIComponent(raw.split("#")[0]);
    assert.ok(
      fs.existsSync(path.resolve(path.dirname(file), target)),
      `${file}: missing ${target}`,
    );
    links++;
  }
}
const secretPattern =
  /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bAKIA[0-9A-Z]{16}\b|\bsk-[A-Za-z0-9]{30,}\b/;
for (const file of files.filter((item) =>
  /\.(?:ts|tsx|mjs|json|yaml|md|example)$/.test(item),
)) {
  // Report only the path on failure, never a potential matched secret value.
  assert.ok(
    !secretPattern.test(read(file)),
    `Potential credential pattern in ${file}`,
  );
}
assert.ok(
  !files.some((file) => /^\.env(?:\.|$)/.test(file) && file !== ".env.example"),
);
for (const file of [
  "docs/demo.md",
  "docs/report/mininet-report.md",
  "docs/report/mininet-report.pdf",
  "tests/e2e/submission.spec.ts",
])
  assert.ok(fs.existsSync(file));
console.log(
  `PASS: 8 elements, 19 ports, 11 connectors, 22 resolved unique attachments; two synchronized rendered diagrams; ${links} local links; credential-pattern/env inventory.`,
);
console.log(
  "Scope: structural/source consistency only; no ACME parser, formal verification or exhaustive secret scan claimed.",
);
