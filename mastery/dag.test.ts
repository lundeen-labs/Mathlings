import { describe, it, expect } from "vitest";
import { SKILL_DAG, prerequisitesOf, isUnlocked, hasCycle } from "./dag";

describe("skill DAG", () => {
  it("every prerequisite id exists as a node", () => {
    for (const node of Object.values(SKILL_DAG)) {
      for (const pre of node.prerequisites) {
        expect(SKILL_DAG[pre]).toBeDefined();
      }
    }
  });

  it("has no cycles", () => {
    expect(hasCycle(SKILL_DAG)).toBe(false);
  });

  it("a root skill (no prerequisites) is always unlocked", () => {
    expect(isUnlocked("number_sense.count", new Set())).toBe(true);
  });

  it("a skill is locked until all prerequisites are mastered", () => {
    expect(isUnlocked("fluency.add_within_20", new Set())).toBe(false);
    expect(isUnlocked("fluency.add_within_20", new Set(["fluency.make_ten"]))).toBe(true);
  });

  it("prerequisitesOf returns the declared prerequisites", () => {
    // Making ten builds on cardinality and on number bonds (architecture §2.3 rule 4: the K.OA.3 edge).
    expect(prerequisitesOf("fluency.make_ten")).toEqual(["number_sense.cardinality", "operations.number_bonds_10"]);
  });

  it("names a grade and at least one standard code on every skill (invariant 7)", () => { // test: every skill names a grade and a standard
    for (const node of Object.values(SKILL_DAG)) { // every playable skill
      expect(["PK", "K", "1", "2", "3"], node.id).toContain(node.grade); // a known grade band
      expect(node.standards.length, node.id).toBeGreaterThan(0); // at least one Common Core or ELOF code
    }
  });
});
