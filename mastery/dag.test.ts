import { describe, it, expect } from "vitest";
import { SKILL_DAG, prerequisitesOf, hasCycle } from "./dag";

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

  it("prerequisitesOf returns the declared prerequisites", () => {
    expect(prerequisitesOf("fluency.make_ten")).toEqual(["number_sense.cardinality"]);
  });
});
