import { describe, it, expect } from "vitest";
import { MATHLINGS, REGIONS, mathlingForSkill } from "./catalog";
import { SKILL_DAG } from "../mastery/dag";

describe("rewards/catalog", () => {
  it("has a unique id for every Mathling", () => {
    const ids = MATHLINGS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("binds exactly one Mathling to every skill in the DAG", () => {
    const skillIds = Object.keys(SKILL_DAG).sort();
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
    expect(regionSkills).toEqual(Object.keys(SKILL_DAG).sort());
  });

  it("keeps every Mathling id it ever shipped, in order: ids are save keys and never change", () => {
    // Display names may change later; ids may not (contract docs/curriculum/delivery/wave-0-1a.md D6).
    expect(MATHLINGS.map((m) => m.id)).toEqual([
      "tally", "howmany", "moreless", "tenny", "sumo", "teenie", "rodney", "equa", // the first eight
      "nexty", "oneup", "biggie", "peeka", "hopsy", "fable", "bondi", "fivey", "riddle", // Wave 1a
      "onny", "twinny", "hefty", // Wave 1b
    ]);
  });

  it("names each Mathling's concept by its skill's topic, and homes it in its skill's region", () => {
    for (const m of MATHLINGS) {
      expect(m.concept, m.id).toBe(SKILL_DAG[m.skill].topic); // the card and the skill graph say the same word
      expect(REGIONS.find((r) => r.skills.includes(m.skill))?.id, m.id).toBe(m.region);
    }
  });

  it("lists the six live Jungle places in map order, with their guides and skills (Wave 1b contract E4)", () => {
    expect(REGIONS.map((r) => [r.id, r.guide, r.skills])).toEqual([
      ["number_meadow", "beaker", ["number_sense.count", "number_sense.count_sequence", "number_sense.cardinality", "number_sense.compare"]],
      ["fact_forest", "rhythm", ["fluency.make_ten", "fluency.count_on", "fluency.doubles_near", "fluency.add_within_20"]],
      ["place_valley", "atlas", ["place_value.teen", "place_value.two_digit"]],
      ["balance_bay", "pixel", ["equality.relation", "equality.unknown_position", "measurement.attributes"]],
      ["jaguar_rocks", "sage", ["number_sense.subitize", "number_sense.one_more_less", "number_sense.compare_numerals"]],
      ["hammock_hollow", "zen", ["operations.join_separate_10", "operations.number_bonds_10", "operations.story_problems_10", "fluency.within_5"]],
    ]);
  });

  it("mathlingForSkill resolves bound creatures and returns undefined otherwise", () => {
    expect(mathlingForSkill("number_sense.count")?.id).toBe("tally");
    expect(mathlingForSkill("not.a.skill")).toBeUndefined();
  });
});
