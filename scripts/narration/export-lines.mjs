// Writes scripts/narration/lines.json: every string the app can speak, with its id.
// Also writes scripts/narration/pending.json, the pending-render ledger: the ids of the
// lines the sprite manifest (public/audio/narration.json) has no clip for yet. Those lines
// play in the on-device voice until Tyler renders them (npm run narration:build on his
// machine), after which the ledger is empty again. See PIPELINE.md, "The pending ledger".
//
// The app's TypeScript uses bundler-style extensionless imports, which plain Node
// cannot resolve, so the modules are loaded through Vite's own SSR loader (vite is
// already a devDependency; no extra runner is installed). `configFile: false` keeps
// the PWA and Tailwind plugins out of a script that only needs to read content.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = resolve(root, "scripts/narration/lines.json");
const pendingOut = resolve(root, "scripts/narration/pending.json"); // the lines still to be rendered
const manifestPath = resolve(root, "public/audio/narration.json"); // id -> [startMs, durationMs], read only

const server = await createServer({
  root,
  configFile: false,
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});

try {
  const { allNarrationLines } = await server.ssrLoadModule("/audio/lines.ts");
  const lines = allNarrationLines();
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify({ lines }, null, 2)}\n`);
  const kinds = {};
  for (const line of lines) for (const kind of line.kinds) kinds[kind] = (kinds[kind] ?? 0) + 1;
  console.log(`narration lines: ${lines.length} -> ${out}`);
  console.log(`by kind: ${JSON.stringify(kinds)}`);

  // The ledger: every line the sprite cannot play yet, sorted by id. The manifest is only read.
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const pending = lines.filter((line) => !Object.hasOwn(manifest, line.id));
  const ids = pending.map((line) => line.id).sort();
  writeFileSync(pendingOut, `${JSON.stringify({ ids }, null, 2)}\n`);
  const bySpeaker = {};
  for (const line of pending) bySpeaker[line.speaker] = (bySpeaker[line.speaker] ?? 0) + 1;
  console.log(`pending render: ${ids.length} -> ${pendingOut}`);
  if (ids.length > 0) console.log(`pending by speaker: ${JSON.stringify(bySpeaker)}`);
} finally {
  await server.close();
}
