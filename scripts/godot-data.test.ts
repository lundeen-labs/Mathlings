import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import { SKILL_DAG } from "../mastery/dag";
import { buildGodotData, buildSkillsExport, buildStoryExport, serializeGodotData } from "./godot-data";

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
  it("exports every skill with its prerequisites, gateway flag and one home region", () => {
    const { skills, regions } = buildSkillsExport();
    expect(skills.map((s) => s.skill_id)).toEqual(Object.keys(SKILL_DAG));
    for (const skill of skills) {
      expect(skill.prerequisite_skill_ids).toEqual(SKILL_DAG[skill.skill_id].prerequisites);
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
  });

  it("exports the story copy of every CONTENT activity, once, in CONTENT order", () => {
    const { activities } = buildStoryExport();
    expect(activities.map((a) => a.activity_id)).toEqual(CONTENT.map((a) => a.id));
    expect(new Set(activities.map((a) => a.activity_type)).size).toBe(7);
    for (const record of activities) {
      expect(record.story_ask).not.toBe("");
      expect(record.first_try_praise).not.toBe("");
      // The retry line leads with the persistence, then repeats the first-try line.
      expect(record.retry_praise).toBe(`You kept trying! ${record.first_try_praise}`);
    }
  });

  it("keeps type-specific fields in parameters and shared fields out of them", () => {
    const { activities } = buildStoryExport();
    const fact = activities.find((a) => a.activity_id === "fact:7-3");
    expect(fact?.parameters).toEqual({ fact: [7, "-", 3] });
    const balance = activities.find((a) => a.activity_id === "balance:2+3:r");
    expect(balance?.parameters).toEqual({ left: { left: 2, op: "+", right: 3 }, right: 5, missing: "right" });
    for (const record of activities) {
      for (const shared of ["id", "type", "skills", "cpa", "promptAudio", "misconceptionTags"]) {
        expect(record.parameters).not.toHaveProperty(shared);
      }
    }
  });
});
