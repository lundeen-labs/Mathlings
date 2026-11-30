// Bundle budget gate: gzip every built JS and CSS asset, print a table and fail the build
// when a chunk or the JS total grows past its budget.
//
// Budgets are measured sizes plus 15% headroom (rounded to the nearest 10 B), so a new dependency or an
// accidental import of a heavy library fails here instead of reaching a child's tablet.
// Re-baselined 2026-11-30 for Curriculum Wave 1a (16 kinds, Hammock Hollow, auto-commit, vine swing),
// LivingPainting video loops, Endless Adaptive Levels (all 23 kinds + Kaernbach ladder) and board/piece
// graphics craft, with zero new dependencies: entry measured 218,174 B -> budget 250,900 B; total JS
// measured 258,803 B -> budget 297,620 B; stylesheet 10,113 B stays inside 10,960 B.
// Re-baselined 2026-11-02 (total JS and stylesheet only) for the World, the child's name and the rewards: from
// 2026-10-31 the entry had grown 17.7% (166,390 to 195,896 B) with 14 lands and 64 areas of story data, 38
// rewards, the name screen and My Jungle, and no new dependency. The ten screens a child reaches after the map
// (name, warm-up, My Jungle, free play, World, land page, the grown-ups' gate, hub, play-together cards,
// settings) became lazy chunks, which brought the entry back to 180,916 B, inside its unchanged 191,350 B
// budget. The total counts every chunk, so it rose to 219,868 B (budget 252,850 B); the stylesheet rose to
// 9,533 B with the seven colour themes (budget 10,960 B).
// Re-baselined 2026-10-31 for the mobile companion: since 2026-10-16 the entry grew 15.2% (144,444 to
// 166,390 B) with the jungle story, journal, animal voices and lip sync (2026-10-17 to 10-30) plus the
// phone layout (short-screen classes and game/viewport.ts, about 300 B). Capacitor itself is not in the
// entry: the native start-up is a lazy chunk browsers never request. Each of the ten animals' drawings
// is its own lazy chunk (2 to 3 KB gzip each, "unnamed chunk" below). Earlier baselines (2026-10-16 jungle
// game flow, 2026-10-15 research roadmap, the first) are in the history.
//   measured (gzip, level 9)            budget (+15%)
//   index-*.js                166,390 B   191,350 B  (the app: React, Zod, idb, the game, the character engine, the story)
//   howler-*.js                 9,982 B    11,480 B  (narration sprite player, loaded on first speech)
//   workbox-window.*.js         2,357 B     2,710 B  (service-worker registration)
//   index-*.css                 9,533 B    10,960 B  (Tailwind output, the activity screen's keyframes, the colour themes; 2026-11-02)
//   total JS                  219,868 B   252,850 B  (the entry, the lazy screen and character chunks, Howler, Workbox, native start-up; 2026-11-02)
// Raising a budget is a deliberate edit to this file, reviewed like any other change.
//
// Run after `vite build`:  node scripts/check-bundle-budget.mjs   (npm run budget)

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ASSETS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "assets");

const TOTAL_JS_BUDGET = 297_620; // every built script together, gzip bytes (258,803 B measured 2026-11-30, +15%)

/** Per-chunk gzip budgets, matched by file-name pattern. First match wins. */
const CHUNK_BUDGETS = [
  { pattern: /^index-.*\.js$/, budget: 250_900, label: "app entry" },
  { pattern: /^howler-.*\.js$/, budget: 11_480, label: "narration player" },
  { pattern: /^workbox-window.*\.js$/, budget: 2_710, label: "service-worker registration" },
  { pattern: /\.css$/, budget: 10_960, label: "stylesheet" }, // the one stylesheet, gzip bytes (9,533 B measured 2026-11-02, +15%)
];

/** A chunk with no named budget (a new lazy chunk) may not be larger than the app entry. */
const UNNAMED_JS_BUDGET = 250_900;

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
