import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";

/**
 * What the app entry chunk holds: every module `src/main.tsx` reaches through static imports. A dynamic
 * `import()` starts a lazy chunk, so it is not followed, and neither is an import that only brings types
 * (`import type`, or a list of `type` names), since the build drops it.
 *
 * The screens that draw boards (`shell/boardScreens.ts`: the play screen, the warm-up and free play) are a
 * lazy chunk of their own (`npm run budget`, 2026-11-04), so the map's first paint never waits for the
 * activity player, the seven renderers, the Stage, the scene builders or the physics.
 */

const ROOT = resolve(__dirname, ".."); // the repository

/**
 * A file's static value imports, as the TypeScript compiler reads them: `import x from "y"`, `import "y"`,
 * `export { x } from "y"`. Parsed with the compiler, not a pattern, so a multi-line import list whose
 * comments hold brackets or semicolons is still seen (a regex skipped `shell/App.tsx`'s own list).
 */
function staticImports(source: string, file = "module.tsx"): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  for (const statement of sf.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const clause = statement.importClause;
      if (clause?.isTypeOnly) continue; // `import type { X } from` brings only types
      const named = clause?.namedBindings;
      const onlyTypes =
        clause !== undefined && clause.name === undefined && named !== undefined && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every((e) => e.isTypeOnly);
      if (onlyTypes) continue; // `{ type A, type B }`: dropped by the build
      found.push(statement.moduleSpecifier.text); // a value import, or one for its effect (no clause)
    } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) {
      if (statement.isTypeOnly) continue; // `export type { X } from`
      const named = statement.exportClause;
      if (named !== undefined && ts.isNamedExports(named) && named.elements.length > 0 && named.elements.every((e) => e.isTypeOnly)) continue;
      found.push(statement.moduleSpecifier.text);
    }
  }
  return found;
}

/** The source file an import names, or null for a package, a stylesheet or a virtual module. */
function resolveImport(from: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null; // a package (react, idb, zod) or `virtual:pwa-register`
  const base = resolve(dirname(from), spec);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (/\.tsx?$/.test(candidate) && existsSync(candidate)) return candidate;
  }
  return null; // CSS and other assets
}

/** Every app module reachable from `start` through static value imports, as paths from the repository. */
function staticGraph(start: string): Set<string> {
  const seen = new Set<string>();
  const queue = [resolve(ROOT, start)];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    const key = relative(ROOT, file);
    if (seen.has(key)) continue;
    seen.add(key);
    for (const spec of staticImports(readFileSync(file, "utf8"), file)) {
      const next = resolveImport(file, spec);
      if (next) queue.push(next);
    }
  }
  return seen;
}

const ENTRY = staticGraph("src/main.tsx");

describe("the app entry chunk", () => {
  it("is walked from src/main.tsx through the shell, the map and the engine", () => {
    // Without these the walker would be reading nothing, and the checks below would pass for the wrong reason.
    for (const module of ["shell/App.tsx", "worldmap/WorldMapView.tsx", "shell/session.ts", "content/index.ts", "story/lands.ts", "player/kernel.ts"]) {
      expect(ENTRY.has(module), module).toBe(true);
    }
  });

  it("holds none of the screens that draw boards", () => {
    const lazyOnly = [
      "shell/boardScreens.ts",
      "shell/PlayScreen.tsx",
      "placement/PlacementView.tsx",
      "sandbox/SandboxView.tsx",
      "player/ActivityPlayer.tsx",
      "manipulatives/renderers.ts",
      "manipulatives/TenFrame.tsx",
      "manipulatives/NumberLine.tsx",
      "manipulatives/BaseTenBlocks.tsx",
      "manipulatives/BalanceScale.tsx",
      "manipulatives/Counters.tsx",
      "manipulatives/MakeTen.tsx",
      "manipulatives/FactRecall.tsx",
      "game/Stage.tsx",
      "game/usePhysics.ts",
    ];
    for (const module of lazyOnly) expect(ENTRY.has(module), module).toBe(false);
  });

  it("holds no scene builder, interaction runtime or physics", () => {
    const boardOnly = [...ENTRY].filter((module) => /^(scenes|interaction|game\/physics)\//.test(module));
    expect(boardOnly).toEqual([]);
  });

  it("still reaches the board screens lazily: the shell imports them with import(), and they reach the boards", () => {
    const app = readFileSync(resolve(ROOT, "shell/App.tsx"), "utf8");
    expect(app).toMatch(/import\("\.\/boardScreens"\)/); // the one lazy chunk the three screens share
    const screens = staticGraph("shell/boardScreens.ts");
    for (const module of ["shell/PlayScreen.tsx", "placement/PlacementView.tsx", "sandbox/SandboxView.tsx", "manipulatives/renderers.ts", "player/ActivityPlayer.tsx", "game/Stage.tsx"]) {
      expect(screens.has(module), module).toBe(true);
    }
  });

  it("reads static imports as the build does", () => {
    const source = [
      'import { a } from "./a";',
      'import type { B } from "./b";',
      'import { type C, type D } from "./c";',
      'import { type E, f } from "./e";',
      'import "./side";',
      'export { g } from "./g";',
      'export type { H } from "./h";',
      'const lazy = () => import("./lazy");',
      "import {",
      "  i,",
      "  j,",
      '} from "./ij";',
      "import {",
      "  PlayScreen, // the play screen (an item); semicolons; too",
      '} from "./boardScreens";',
    ].join("\n");
    expect(staticImports(source).sort()).toEqual(["./a", "./boardScreens", "./e", "./g", "./ij", "./side"]);
  });

  it("follows shell/App.tsx's own multi-line import of the database, whose comment holds brackets", () => {
    const app = staticImports(readFileSync(resolve(ROOT, "shell/App.tsx"), "utf8"), "shell/App.tsx");
    expect(app).toContain("../persistence/db");
  });
});

/** Every import of a file, static or `import()`, with its node (parents set) and whether it is dynamic. */
function everyImport(source: string, file: string): { spec: string; dynamic: boolean; node: ts.Node; sf: ts.SourceFile }[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: { spec: string; dynamic: boolean; node: ts.Node; sf: ts.SourceFile }[] = [];
  const visit = (node: ts.Node): void => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      found.push({ spec: node.moduleSpecifier.text, dynamic: false, node, sf });
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      found.push({ spec: node.arguments[0].text, dynamic: true, node, sf });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

/** Folders and files that hold no app or tooling source (builds, native shells, assets, docs). */
const NOT_SOURCE = new Set(["node_modules", "dist", "dist-probe", "godot", "android", "ios", "docs", "public", "notebooks", "test-results", "playwright-report", ".git", ".lighthouseci"]);

/** Every TypeScript source file of the repository (app, tests, e2e, scripts), as paths from the repository. */
function sourceFiles(dir = ROOT): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (NOT_SOURCE.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx|mjs)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) out.push(relative(ROOT, path));
  }
  return out;
}

/** Whether a file's code (not its comments) names the probe flag `__PROBE__`. Input: a path from the repository. */
function namesProbeFlag(file: string): boolean {
  const source = readFileSync(resolve(ROOT, file), "utf8");
  if (!source.includes("__PROBE__")) return false;
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let named = false;
  const visit = (node: ts.Node): void => {
    if (ts.isIdentifier(node) && node.text === "__PROBE__") named = true;
    else ts.forEachChild(node, visit);
  };
  visit(sf);
  return named;
}

/** True when `node` sits in the "then" branch of an `if (__PROBE__ && …has("probe"))`. */
function inProbeBranch(node: ts.Node, sf: ts.SourceFile): boolean {
  for (let at: ts.Node = node; at.parent; at = at.parent) {
    const parent = at.parent;
    if (ts.isIfStatement(parent) && parent.thenStatement === at) {
      const test = parent.expression;
      const guarded =
        ts.isBinaryExpression(test) &&
        test.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
        ts.isIdentifier(test.left) &&
        test.left.text === "__PROBE__" && // the constant first, so `false && …` folds and the branch is dropped
        /\.has\("probe"\)/.test(test.right.getText(sf));
      if (guarded) return true;
    }
  }
  return false;
}

describe("the kind probe is in the probe build only (contract wave-1b.md E23, F6)", () => {
  const files = sourceFiles();
  const probeModule = (from: string, spec: string) => {
    const target = resolveImport(resolve(ROOT, from), spec);
    return target !== null && relative(ROOT, target).startsWith("shell/probe/");
  };

  it("reads every source file of the repository", () => {
    for (const file of ["src/main.tsx", "shell/App.tsx", "shell/probe/ProbeView.tsx", "e2e/fit-probe.mjs", "scripts/mobile/fit-check.mjs"]) expect(files, file).toContain(file);
  });

  it("is imported by src/main.tsx alone, with import(), inside if (__PROBE__ && …has(\"probe\"))", () => {
    const importers = files.flatMap((file) =>
      file.startsWith("shell/probe/")
        ? [] // the probe's own modules and tests
        : everyImport(readFileSync(resolve(ROOT, file), "utf8"), file)
            .filter((i) => probeModule(file, i.spec))
            .map((i) => ({ file, ...i })),
    );
    expect(importers.map((i) => i.file)).toEqual(["src/main.tsx"]);
    const [main] = importers;
    expect(main.dynamic, "a lazy import(), so the probe is a chunk of its own").toBe(true);
    expect(inProbeBranch(main.node, main.sf), "inside the __PROBE__ branch, which the shipped build drops").toBe(true);
  });

  it("holds no probe module in the app entry", () => {
    expect([...ENTRY].filter((module) => module.startsWith("shell/probe/"))).toEqual([]);
  });

  it("reads __PROBE__ in src/main.tsx only, so nothing audio/lines.ts reaches touches it", () => {
    // `scripts/narration/export-lines.mjs` loads audio/lines.ts through Vite with no `define`, and
    // `npm run godot:data` runs under tsx: in either, a module reading the name would throw.
    const readers = files.filter((file) => !/\.test\.tsx?$/.test(file) && namesProbeFlag(file));
    expect(readers.sort()).toEqual(["src/main.tsx", "vite.config.ts"]); // where it is read, and where it is defined
    const lines = staticGraph("audio/lines.ts");
    expect(lines.size).toBeGreaterThan(10); // the walker reached the content and the copy
    expect([...lines].filter(namesProbeFlag)).toEqual([]);
  });

  it("finds the branch the way the build folds it", () => {
    const guarded = 'if (__PROBE__ && new URLSearchParams(location.search).has("probe")) { void import("../shell/probe/ProbeView"); }';
    const unguarded = 'if (new URLSearchParams(location.search).has("probe") && __PROBE__) { void import("../shell/probe/ProbeView"); }';
    const outside = 'void import("../shell/probe/ProbeView"); if (__PROBE__ && params.has("probe")) {}';
    const at = (source: string) => {
      const [i] = everyImport(source, "src/main.tsx");
      return inProbeBranch(i.node, i.sf);
    };
    expect([at(guarded), at(unguarded), at(outside)]).toEqual([true, false, false]);
  });
});
