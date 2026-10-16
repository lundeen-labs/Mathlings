/**
 * npm run godot:data — regenerate godot/data/*.json from the TypeScript source of truth
 * (skill DAG, regions, content, story copy). Run it after changing any of those; the
 * vitest drift guard (scripts/godot-data.test.ts) fails until the committed files match.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGodotData, serializeGodotData } from "./godot-data";

const outputDirectory = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data");
mkdirSync(outputDirectory, { recursive: true });

for (const [fileName, data] of Object.entries(buildGodotData())) {
  const text = serializeGodotData(data);
  writeFileSync(join(outputDirectory, fileName), text, "utf8");
  console.log(`godot:data wrote godot/data/${fileName} (${text.length} bytes)`);
}
