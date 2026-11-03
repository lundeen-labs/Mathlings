import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { serializeGodotData } from "./godot-data";
import { buildRegionsExport } from "./regions-data";

const committed = (): string => readFileSync(join(dirname(fileURLToPath(import.meta.url)), "regions.json"), "utf8").replace(/\r\n/g, "\n");

describe("scripts/regions.json", () => {
  it("equals a fresh export (run npm run godot:data)", () => {
    expect(committed()).toBe(serializeGodotData(buildRegionsExport()));
  });

  it("lists every live Jungle region in map order, the two Wave 1a places included", () => {
    const { regions } = buildRegionsExport();
    expect(regions.map((r) => r.id)).toEqual(REGIONS.map((r) => r.id));
    expect(regions.map((r) => r.name)).toEqual(["Banana Grove", "Lily Pond", "Tower Cliffs", "Seesaw River", "Jaguar Rocks", "Hammock Hollow"]);
    for (const r of regions) expect(r.guide, r.id).toBe(REGIONS.find((x) => x.id === r.id)?.guide);
  });
});
