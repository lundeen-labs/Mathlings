import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import { SKILL_DAG } from "../mastery/dag";
import { FIRST_TRY_CHEER } from "../game/story";
import { buildGodotData, buildSkillsExport, buildStoryExport, godotItems, serializeGodotData } from "./godot-data";

const dataDirectory = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data");

function committed(fileName: string): string {
  // A checkout with CRLF line endings must not read as drift.
  return readFileSync(join(dataDirectory, fileName), "utf8").replace(/\r\n/g, "\n");
}

describe("godot/data drift guard", () => {
  // If one of these fails, the TypeScript changed without `npm run godot:data` being re-run.
  for (const [fileName, data] of Object.entries(buildGodotData())) {
    it(`godot/data/${fileName} equals a fresh export (run npm run godot:data)`, () => {
      expect(committed(fileName)).toBe(serializeGodotData(data));
    });
  }
});

describe("godot data export", () => {
  it("exports every skill an exported item uses, with its prerequisites among them, gateway flag and one home region", () => {
    const { skills, regions } = buildSkillsExport();
    const used = new Set(godotItems().flatMap((a) => a.skills));
    expect(skills.map((s) => s.skill_id)).toEqual(Object.keys(SKILL_DAG).filter((id) => used.has(id)));
    for (const skill of skills) {
      expect(skill.prerequisite_skill_ids).toEqual(SKILL_DAG[skill.skill_id].prerequisites.filter((pre) => used.has(pre)));
      expect(skill.is_gateway).toBe(SKILL_DAG[skill.skill_id].gateway === true);
      const home = regions.find((r) => r.region_id === skill.region_id);
      expect(home?.skill_ids).toContain(skill.skill_id);
    }
    expect(skills.filter((s) => s.is_gateway).map((s) => s.skill_id)).toEqual([
      "number_sense.count",
      "fluency.add_within_20",
      "place_value.two_digit",
      "equality.relation",
    ]);
    for (const region of regions) for (const skill of region.skill_ids) expect(used.has(skill), `${region.region_id} ${skill}`).toBe(true);
  });

  it("projects onto Godot's own graph and four regions, however far the curriculum grows", () => {
    // godot/scripts/core/skills.gd: the eight original skills, their edges and the four regions, unchanged
    // by Wave 1a's new skills, edges (make ten's number bonds) and places (Jaguar Rocks, Hammock Hollow).
    const { skills, regions } = buildSkillsExport();
    expect(Object.fromEntries(skills.map((s) => [s.skill_id, s.prerequisite_skill_ids]))).toEqual({
      "number_sense.count": [],
      "number_sense.cardinality": ["number_sense.count"],
      "number_sense.compare": ["number_sense.cardinality"],
      "fluency.make_ten": ["number_sense.cardinality"],
      "fluency.add_within_20": ["fluency.make_ten"],
      "place_value.teen": ["number_sense.cardinality"],
      "place_value.two_digit": ["place_value.teen"],
      "equality.relation": ["fluency.add_within_20"],
    });
    expect(regions.map((r) => [r.region_id, r.skill_ids])).toEqual([
      ["number_meadow", ["number_sense.count", "number_sense.cardinality", "number_sense.compare"]],
      ["fact_forest", ["fluency.make_ten", "fluency.add_within_20"]],
      ["place_valley", ["place_value.teen", "place_value.two_digit"]],
      ["balance_bay", ["equality.relation"]],
    ]);
  });

  it("exports the story copy of every default-kind activity, once, in CONTENT order", () => {
    const { activities } = buildStoryExport();
    expect(activities.map((a) => a.activity_id)).toEqual(CONTENT.filter((a) => a.variant === undefined).map((a) => a.id));
    expect(godotItems().every((a) => a.variant === undefined)).toBe(true);
    expect(new Set(activities.map((a) => a.activity_type)).size).toBe(7);
    for (const record of activities) {
      expect(record.story_ask).not.toBe("");
      expect(record.first_try_praise).not.toBe("");
      // The retry line leads with the persistence, the first-try line with the guide's cheer, and
      // both then name the same work.
      expect(record.retry_praise.startsWith("You kept trying! ")).toBe(true);
      const work = record.retry_praise.slice("You kept trying! ".length);
      const cheer = Object.values(FIRST_TRY_CHEER).find((c) => record.first_try_praise === `${c} ${work}`);
      expect(cheer, record.activity_id).toBeDefined();
    }
  });

  it("keeps type-specific fields in parameters and shared fields out of them", () => {
    const { activities } = buildStoryExport();
    const fact = activities.find((a) => a.activity_id === "fact:7-3");
    expect(fact?.parameters).toEqual({ fact: [7, "-", 3] });
    const balance = activities.find((a) => a.activity_id === "balance:2+3:r");
    expect(balance?.parameters).toEqual({ left: { left: 2, op: "+", right: 3 }, right: 5, missing: "right" });
    for (const record of activities) {
      for (const shared of ["id", "type", "variant", "skills", "cpa", "promptAudio", "misconceptionTags"]) {
        expect(record.parameters).not.toHaveProperty(shared);
      }
    }
  });

  it("leaves every variant kind out: Barrel of Monkeys and Leap Frog are not Godot kinds", () => {
    const { activities } = buildStoryExport();
    expect(activities.filter((a) => a.activity_id.startsWith("ten_frame_build:chain-"))).toEqual([]);
    expect(activities.filter((a) => a.activity_id.startsWith("number_line_jump:leap-"))).toEqual([]);
    expect(CONTENT.length - activities.length).toBe(CONTENT.filter((a) => a.variant !== undefined).length); // only the variant kinds are dropped
    for (const record of activities) expect(record.parameters).not.toHaveProperty("variant");
  });
});
