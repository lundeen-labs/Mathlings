import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SKILL_DAG } from "../mastery/dag";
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

  it("gives each region its skills in teaching order, every engine skill once (the fit probe seeds from them)", () => {
    const { regions } = buildRegionsExport();
    for (const r of regions) expect(r.skills, r.id).toEqual(REGIONS.find((x) => x.id === r.id)?.skills);
    const all = regions.flatMap((r) => r.skills);
    expect(new Set(all).size).toBe(all.length); // no skill in two places
    expect([...all].sort()).toEqual(Object.keys(SKILL_DAG).sort()); // the three Wave 1b skills included, with no items yet
  });
});
