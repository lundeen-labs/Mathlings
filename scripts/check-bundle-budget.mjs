// Bundle budget gate: gzip every built JS and CSS asset, print a table and fail the build
// when a chunk or the JS total grows past its budget.
//
// Budgets are measured sizes plus 15% headroom (rounded to the nearest 10 B), so a new dependency or an
// accidental import of a heavy library fails here instead of reaching a child's tablet.
// Re-baselined 2026-10-15 after the research roadmap merged (CPA pictorial and abstract tiers, free play,
// play-together cards, the warm-up, and the lazy Howler narration chunk); the first baseline is in the history.
//   measured (gzip, level 9)            budget (+15%)
//   index-*.js                122,816 B   141,240 B  (the app: React, Zod, idb, the game)
//   howler-*.js                 9,982 B    11,480 B  (narration sprite player, loaded on first speech)
//   workbox-window.*.js         2,357 B     2,710 B  (service-worker registration)
//   index-*.css                 6,897 B     7,930 B  (Tailwind output)
//   total JS                  135,155 B   155,430 B
// Re-baselined 2026-10-16 for the jungle world (package P3 of docs/plans/2026-10-16-jungle-revamp.md): the
// character rig engine, the layered parallax jungle backdrop, the journey map, Jungle Friends and the restyled
// screens joined the entry, and each animal's art became its own lazy chunk.
//   measured (gzip, level 9)            budget
//   index-*.js                146,991 B   162,420 B  (the 141,240 B budget + 15%, the ceiling the plan allows)
//   <animal>-*.js (10 rigs)     1,739 B to 2,685 B each   3,500 B each  (character art, loaded on first show)
//   moves-*.js                    836 B     3,500 B  (clip helpers the rigs share)
//   index-*.css                 6,848 B     7,930 B  (unchanged)
//   total JS                  181,904 B   209,190 B  (+15%)
// Raising a budget is a deliberate edit to this file, reviewed like any other change.
//
// Run after `vite build`:  node scripts/check-bundle-budget.mjs   (npm run budget)

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ASSETS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "assets");

const TOTAL_JS_BUDGET = 209_190;

/** Per-chunk gzip budgets, matched by file-name pattern. First match wins. */
const CHUNK_BUDGETS = [
  { pattern: /^index-.*\.js$/, budget: 162_420, label: "app entry" },
  {
    pattern: /^(newton|beaker|rhythm|atlas|pixel|palette|zen|echo|sage|journey|moves)-.*\.js$/,
    budget: 3_500,
    label: "character art",
  },
  { pattern: /^howler-.*\.js$/, budget: 11_480, label: "narration player" },
  { pattern: /^workbox-window.*\.js$/, budget: 2_710, label: "service-worker registration" },
  { pattern: /\.css$/, budget: 7_930, label: "stylesheet" },
];

/** A chunk with no named budget (a new lazy chunk) may not be larger than the app entry. */
const UNNAMED_JS_BUDGET = 141_240;

function formatBytes(bytes) {
  return `${bytes.toLocaleString("en-US")} B`;
}

function listAssets() {
  let names;
  try {
    names = readdirSync(ASSETS_DIR);
  } catch {
    console.error(`No build output at ${ASSETS_DIR}. Run "vite build" first.`);
    process.exit(2);
  }
  return names
    .filter((name) => /\.(js|css)$/.test(name) && statSync(join(ASSETS_DIR, name)).isFile())
    .sort();
}

const rows = listAssets().map((name) => {
  const raw = readFileSync(join(ASSETS_DIR, name));
  const gzip = gzipSync(raw, { level: 9 }).length;
  const named = CHUNK_BUDGETS.find((entry) => entry.pattern.test(name));
  const budget = named ? named.budget : UNNAMED_JS_BUDGET;
  return { name, raw: raw.length, gzip, budget, label: named ? named.label : "unnamed chunk" };
});

if (rows.length === 0) {
  console.error(`No .js or .css files in ${ASSETS_DIR}.`);
  process.exit(2);
}

const totalJs = rows.filter((row) => row.name.endsWith(".js")).reduce((sum, row) => sum + row.gzip, 0);

const failures = [];
const header = ["asset", "what", "raw", "gzip", "budget", "used"];
const table = rows.map((row) => {
  const used = Math.round((row.gzip / row.budget) * 100);
  if (row.gzip > row.budget) {
    failures.push(`${row.name}: ${formatBytes(row.gzip)} gzip is over its ${formatBytes(row.budget)} budget`);
  }
  return [row.name, row.label, formatBytes(row.raw), formatBytes(row.gzip), formatBytes(row.budget), `${used}%`];
});
table.push([
  "TOTAL JS",
  "all scripts",
  "",
  formatBytes(totalJs),
  formatBytes(TOTAL_JS_BUDGET),
  `${Math.round((totalJs / TOTAL_JS_BUDGET) * 100)}%`,
]);
if (totalJs > TOTAL_JS_BUDGET) {
  failures.push(`total JS: ${formatBytes(totalJs)} gzip is over the ${formatBytes(TOTAL_JS_BUDGET)} budget`);
}

const widths = header.map((title, column) => Math.max(title.length, ...table.map((line) => line[column].length)));
const render = (cells) => cells.map((cell, column) => cell.padEnd(widths[column])).join("  ");
console.log(render(header));
console.log(widths.map((width) => "-".repeat(width)).join("  "));
for (const line of table) console.log(render(line));

if (failures.length > 0) {
  console.error(`\nBundle budget exceeded:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log("\nBundle budget met.");
