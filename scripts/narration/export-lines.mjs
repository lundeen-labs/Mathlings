// Writes scripts/narration/lines.json: every string the app can speak, with its id.
//
// The app's TypeScript uses bundler-style extensionless imports, which plain Node
// cannot resolve, so the modules are loaded through Vite's own SSR loader (vite is
// already a devDependency; no extra runner is installed). `configFile: false` keeps
// the PWA and Tailwind plugins out of a script that only needs to read content.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = resolve(root, "scripts/narration/lines.json");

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
} finally {
  await server.close();
}
