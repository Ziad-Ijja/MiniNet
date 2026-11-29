import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const normalize = (file) => path.resolve(file).replaceAll("\\", "/");
const businessNames = [
  "user-manager",
  "post-manager",
  "friend-manager",
  "message-service",
];
const nodeBuiltins = new Set(
  builtinModules.flatMap((name) => [name, name.replace(/^node:/, "")]),
);
const forbiddenServerPackage = (name) =>
  name === "server-only" ||
  name.startsWith("node:") ||
  nodeBuiltins.has(name) ||
  /^(?:@prisma\/|prisma(?:\/|$)|pg(?:\/|$)|postgres(?:\/|$)|better-sqlite3(?:\/|$))/.test(
    name,
  );
const frameworkPackage = (name) =>
  /^(?:next|react|react-dom)(?:\/|$)/.test(name);
// Neutral domain validation is allowed; this is not a framework/DB adapter escape.
const neutralBusinessPackage = (name) => /^(?:zod)(?:\/|$)/.test(name);

function isTypeOnly(node) {
  if (node.isTypeOnly) return true;
  if (ts.isImportDeclaration(node) && node.importClause) {
    if (node.importClause.isTypeOnly) return true;
    const bindings = node.importClause.namedBindings;
    return (
      !node.importClause.name &&
      bindings &&
      ts.isNamedImports(bindings) &&
      bindings.elements.length > 0 &&
      bindings.elements.every((item) => item.isTypeOnly)
    );
  }
  return false;
}

function readImports(source) {
  const imports = [];
  const record = (literal, node, typeOnly = false) => {
    imports.push({
      specifier:
        literal && ts.isStringLiteralLike(literal) ? literal.text : null,
      typeOnly,
      line:
        source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
    });
  };
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    ) {
      record(node.moduleSpecifier, node, isTypeOnly(node));
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      node.moduleReference.expression
    ) {
      record(node.moduleReference.expression, node, node.isTypeOnly);
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument)
    ) {
      record(node.argument.literal, node, true);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === "require"))
    ) {
      record(node.arguments[0], node);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return imports;
}

// Accept an in-memory source map as well as repository files so negative fixtures
// exercise the same AST parsing, TypeScript resolution, and graph traversal.
export function checkBoundaries(rootDirectory, files, compilerOptions = {}) {
  const root = normalize(rootDirectory);
  const sources = new Map(
    Object.entries(files).map(([file, content]) => [
      normalize(path.resolve(root, file)),
      content,
    ]),
  );
  const relative = (file) => path.posix.relative(root, normalize(file));
  const options = {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    baseUrl: root,
    paths: { "@/*": ["./src/*"] },
    ...compilerOptions,
  };
  const host = {
    ...ts.sys,
    fileExists: (file) =>
      sources.has(normalize(file)) || ts.sys.fileExists(file),
    readFile: (file) => sources.get(normalize(file)) ?? ts.sys.readFile(file),
    directoryExists: (directory) =>
      [...sources.keys()].some((file) =>
        file.startsWith(normalize(directory) + "/"),
      ) || ts.sys.directoryExists(directory),
  };
  const graph = new Map();
  const violations = [];
  const add = (file, edge, rule, detail) =>
    violations.push({ file: relative(file), line: edge.line, rule, detail });
  const component = (file) =>
    /^src\/components\/([^/]+)\//.exec(relative(file))?.[1];
  const serverPath = (file) => {
    const name = relative(file);
    return (
      name.startsWith("src/infrastructure/") ||
      name.startsWith("src/architecture/ports/") ||
      name === "src/architecture/contracts/internal.ts" ||
      (name.startsWith("src/components/") &&
        name !== "src/components/application-api/dto.ts")
    );
  };

  for (const [file, content] of sources) {
    const source = ts.createSourceFile(
      file,
      content,
      ts.ScriptTarget.Latest,
      true,
    );
    const edges = readImports(source)
      .map((edge) => ({
        ...edge,
        target: edge.specifier
          ? ts.resolveModuleName(edge.specifier, file, options, host)
              .resolvedModule?.resolvedFileName
          : undefined,
      }))
      .map((edge) => ({
        ...edge,
        target: edge.target ? normalize(edge.target) : undefined,
      }));
    const client =
      relative(file).startsWith("src/ui/") ||
      source.statements.some(
        (statement) =>
          ts.isExpressionStatement(statement) &&
          ts.isStringLiteral(statement.expression) &&
          statement.expression.text === "use client",
      );
    graph.set(file, { edges, client });
    for (const edge of edges) {
      const name = relative(file);
      const target = edge.target ? relative(edge.target) : "";
      const owner = component(file);
      const targetOwner = edge.target ? component(edge.target) : undefined;
      if (!edge.specifier) {
        add(
          file,
          edge,
          "literal-imports",
          "Dynamic imports and require calls must use literal module names for boundary verification.",
        );
        continue;
      }
      if (
        edge.target &&
        /\.(?:[cm]?[jt]s|[jt]sx)$/.test(edge.target) &&
        !edge.target.includes("/node_modules/") &&
        !sources.has(edge.target)
      ) {
        add(
          file,
          edge,
          "uninspected-local-import",
          "Local source dependencies must live in the inspected app/src/prisma graph; move the module there instead of bypassing boundary traversal.",
        );
      }
      if (
        (edge.specifier.startsWith(".") || edge.specifier.startsWith("@/")) &&
        !edge.target &&
        !(
          edge.specifier.endsWith(".css") &&
          ts.sys.fileExists(path.resolve(path.dirname(file), edge.specifier))
        )
      ) {
        add(
          file,
          edge,
          "resolved-local-import",
          `Cannot resolve ${edge.specifier}.`,
        );
      }
      if (
        name.startsWith("src/architecture/") &&
        (!edge.target || !target.startsWith("src/architecture/"))
      ) {
        add(
          file,
          edge,
          "shared-contracts",
          "Shared contracts may depend only on other shared architecture modules.",
        );
      }
      if (businessNames.includes(owner)) {
        if (
          forbiddenServerPackage(edge.specifier) ||
          frameworkPackage(edge.specifier) ||
          (edge.target &&
            !(
              edge.target.includes("/node_modules/") &&
              neutralBusinessPackage(edge.specifier)
            ) &&
            !target.startsWith("src/architecture/") &&
            targetOwner !== owner)
        ) {
          add(
            file,
            edge,
            "business-boundary",
            "Business components use shared ports and their own internals, never framework/database/infrastructure or another component implementation.",
          );
        }
      }
      if (
        owner === "application-api" &&
        ((targetOwner && targetOwner !== owner) ||
          target.startsWith("src/infrastructure/") ||
          forbiddenServerPackage(edge.specifier))
      ) {
        add(
          file,
          edge,
          "application-boundary",
          "ApplicationAPI depends on shared business ports, not implementations or persistence.",
        );
      }
      const storageBoundary =
        owner === "storage" ||
        name.startsWith("src/infrastructure/database/") ||
        name.startsWith("prisma/");
      const compositionRoot = name.startsWith(
        "src/infrastructure/composition/",
      );
      if (
        edge.target &&
        (targetOwner === "storage" ||
          target.startsWith("src/infrastructure/database/")) &&
        !storageBoundary &&
        !compositionRoot
      ) {
        add(
          file,
          edge,
          "database-boundary",
          "Only Storage and the composition root may import persistence implementations/adapters.",
        );
      }
      if (
        targetOwner &&
        targetOwner !== owner &&
        !compositionRoot &&
        !(name.startsWith("app/") && targetOwner === "application-api") &&
        !(target === "src/components/application-api/dto.ts" && edge.typeOnly)
      ) {
        add(
          file,
          edge,
          "component-import",
          "Other components' implementations are private; use shared ports and composition wiring.",
        );
      }
      if (
        /^(?:@prisma\/|prisma(?:\/|$)|pg(?:\/|$)|postgres(?:\/|$))/.test(
          edge.specifier,
        ) &&
        !storageBoundary
      ) {
        add(
          file,
          edge,
          "database-boundary",
          "Database libraries belong only to Storage and its database adapter.",
        );
      }
      if (
        name.startsWith("app/") &&
        ((targetOwner && targetOwner !== "application-api") ||
          (target.startsWith("src/infrastructure/") &&
            !target.startsWith("src/infrastructure/composition/")))
      ) {
        add(
          file,
          edge,
          "web-entry",
          "Pages/routes enter through ApplicationAPI/composition, never business implementations or database adapters.",
        );
      }
    }
  }

  for (const [entry, node] of graph) {
    if (!node.client) continue;
    const walk = (file, seen, chain) => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const edge of graph.get(file)?.edges ?? []) {
        if (!edge.specifier) continue;
        if (
          forbiddenServerPackage(edge.specifier) ||
          (edge.target && serverPath(edge.target))
        ) {
          add(
            entry,
            edge,
            "client-server-separation",
            `${[...chain, relative(file), edge.specifier].join(" -> ")} reaches server-only code/contracts.`,
          );
        }
        // Follow type-only barrels as well: erased imports cannot leak runtime
        // values, but must not expose credential/session contracts to browser code.
        if (edge.target && graph.has(edge.target))
          walk(edge.target, seen, [...chain, relative(file)]);
      }
    };
    walk(entry, new Set(), []);
  }
  return violations;
}

export function inspectRepository(rootDirectory) {
  const root = normalize(rootDirectory);
  const files = {};
  const collect = (directory) => {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) collect(file);
      else if (/\.(?:[cm]?[jt]s|[jt]sx)$/.test(entry.name))
        files[path.relative(root, file)] = fs.readFileSync(file, "utf8");
    }
  };
  for (const directory of ["app", "src", "prisma"])
    collect(path.join(root, directory));
  const config = ts.readConfigFile(
    path.join(root, "tsconfig.json"),
    ts.sys.readFile,
  );
  if (config.error)
    throw new Error(
      ts.flattenDiagnosticMessageText(config.error.messageText, "\n"),
    );
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  return {
    checkedFiles: Object.keys(files).length,
    violations: checkBoundaries(root, files, parsed.options),
  };
}

if (
  process.argv[1] &&
  normalize(process.argv[1]) === normalize(fileURLToPath(import.meta.url))
) {
  const result = inspectRepository(process.cwd());
  for (const violation of result.violations)
    console.error(
      `${violation.file}:${violation.line} [${violation.rule}] ${violation.detail}`,
    );
  if (result.violations.length) process.exitCode = 1;
  else
    console.log(
      `Architecture boundaries passed for ${result.checkedFiles} source files.`,
    );
}
