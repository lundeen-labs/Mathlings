/**
 * npm run godot:data — regenerate godot/data/*.json from the TypeScript source of truth
 * (skill DAG, regions, content, story copy), and scripts/regions.json (the live Jungle regions
 * the e2e specs and the phone-fit probe walk). Run it after changing any of those; the vitest
 * drift guards (scripts/godot-data.test.ts, scripts/regions-data.test.ts) fail until the
 * committed files match.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGodotData, serializeGodotData } from "./godot-data";
import { buildRegionsExport } from "./regions-data";

const scriptsDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = join(scriptsDirectory, "..", "godot", "data");
mkdirSync(outputDirectory, { recursive: true });

for (const [fileName, data] of Object.entries(buildGodotData())) {
  const text = serializeGodotData(data);
  writeFileSync(join(outputDirectory, fileName), text, "utf8");
  console.log(`godot:data wrote godot/data/${fileName} (${text.length} bytes)`);
}

const regions = serializeGodotData(buildRegionsExport()); // the same two-space JSON with a trailing newline
writeFileSync(join(scriptsDirectory, "regions.json"), regions, "utf8");
console.log(`godot:data wrote scripts/regions.json (${regions.length} bytes)`);
