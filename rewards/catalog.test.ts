import { describe, it, expect } from "vitest";
import { MATHLINGS, REGIONS, mathlingForSkill } from "./catalog";
import { SKILL_DAG } from "../mastery/dag";
import { CONTENT } from "../content/index";

describe("rewards/catalog", () => {
  it("has a unique id for every Mathling", () => {
    const ids = MATHLINGS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // The Mathlings are the Jungle's: one per Jungle skill. The Coral Reef's skills have no Mathling yet.
  const jungleSkills = REGIONS.flatMap((r) => r.skills);
  it("binds exactly one Mathling to every Jungle skill in the DAG", () => {
    const skillIds = Object.keys(SKILL_DAG).filter((id) => jungleSkills.includes(id)).sort();
    const mathlingSkills = MATHLINGS.map((m) => m.skill).sort();
    expect(mathlingSkills).toEqual(skillIds);
    // …and no Mathling points at a skill the DAG doesn't define.
    for (const m of MATHLINGS) expect(SKILL_DAG[m.skill]).toBeDefined();
  });

  it("gateway flags mirror the DAG's gateway nodes (no drift)", () => {
    for (const m of MATHLINGS) {
      expect(m.gateway).toBe(SKILL_DAG[m.skill].gateway === true);
    }
  });

  it("assigns every Mathling to a defined region, and regions cover all skills once", () => {
    const regionIds = new Set(REGIONS.map((r) => r.id));
    for (const m of MATHLINGS) expect(regionIds.has(m.region)).toBe(true);
    const regionSkills = REGIONS.flatMap((r) => r.skills).sort();
    const placed = new Set(CONTENT.filter((a) => a.place !== undefined).flatMap((a) => a.skills)); // skills played only in a story place (the reef, Toucan Treetops)
    expect(regionSkills).toEqual(Object.keys(SKILL_DAG).filter((id) => !placed.has(id)).sort()); // every other skill is a region's
    for (const id of regionSkills) expect(SKILL_DAG[id]).toBeDefined();
  });

  it("mathlingForSkill resolves bound creatures and returns undefined otherwise", () => {
    expect(mathlingForSkill("number_sense.count")?.id).toBe("tally");
    expect(mathlingForSkill("not.a.skill")).toBeUndefined();
  });
});
