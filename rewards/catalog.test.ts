import { describe, it, expect } from "vitest";
import { MATHLINGS, REGIONS, mathlingForSkill } from "./catalog";
import { SKILL_DAG } from "../mastery/dag";
import { LANDS } from "../story/lands"; // every land's places and skills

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
    const otherLands = new Set(LANDS.filter((l) => l.id !== "jungle").flatMap((l) => l.places.flatMap((p) => p.skills))); // skills that belong to other lands
    const jungleAreas = new Set(LANDS.find((l) => l.id === "jungle")!.places.filter((p) => !REGIONS.some((r) => r.id === p.id)).flatMap((p) => p.skills)); // skills of the Jungle's newer areas
    expect(regionSkills).toEqual(Object.keys(SKILL_DAG).filter((id) => !otherLands.has(id) && !jungleAreas.has(id)).sort()); // every graph skill of the four regions
    for (const id of regionSkills) expect(SKILL_DAG[id]).toBeDefined();
  });

  // Mathlings stay the Jungle's: they have no art of their own (the cards borrow the region guide's frame) and
  // new creature art is painted offline (scripts/sprites), so other lands' skills earn stickers and souvenirs instead.
  it("binds no Mathling to a skill outside the Jungle's four regions", () => {
    for (const m of MATHLINGS) expect(jungleSkills, m.id).toContain(m.skill);
    for (const land of LANDS.filter((l) => l.id !== "jungle")) {
      for (const p of land.places) for (const s of p.skills) expect(mathlingForSkill(s), `${land.id} ${s}`).toBeUndefined();
    }
  });

  it("mathlingForSkill resolves bound creatures and returns undefined otherwise", () => {
    expect(mathlingForSkill("number_sense.count")?.id).toBe("tally");
    expect(mathlingForSkill("not.a.skill")).toBeUndefined();
  });
});
