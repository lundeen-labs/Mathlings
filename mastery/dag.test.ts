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
    expect(prerequisitesOf("fluency.make_ten")).toEqual(["number_sense.cardinality", "operations.number_bonds_10"]);
    expect(prerequisitesOf("not.a.skill")).toEqual([]);
  });

  it("keys every node by its own id and gives it a label, a grade, a topic and at least one standard", () => {
    for (const [key, node] of Object.entries(SKILL_DAG)) {
      expect(node.id).toBe(key);
      expect(node.label.trim(), key).not.toBe("");
      expect(node.topic.trim(), key).not.toBe("");
      expect(node.standards.length, key).toBeGreaterThan(0);
      expect(["PK", "K", "1", "2", "3"], key).toContain(node.grade);
    }
  });

  it("holds the Wave 1a skills with exactly the interim edges of the contract (no count_on yet)", () => {
    // docs/curriculum/delivery/wave-0-1a.md §3 F0.5.
    const edges = Object.fromEntries(Object.values(SKILL_DAG).map((n) => [n.id, n.prerequisites]));
    expect(edges).toEqual({
      "number_sense.count": [],
      "number_sense.cardinality": ["number_sense.count"],
      "number_sense.compare": ["number_sense.cardinality"],
      "fluency.make_ten": ["number_sense.cardinality", "operations.number_bonds_10"],
      "fluency.add_within_20": ["fluency.make_ten"],
      "place_value.teen": ["number_sense.cardinality"],
      "place_value.two_digit": ["place_value.teen"],
      "equality.relation": ["fluency.add_within_20"],
      "number_sense.count_sequence": ["number_sense.count"],
      "number_sense.one_more_less": ["number_sense.cardinality"],
      "number_sense.compare_numerals": ["number_sense.compare"],
      "number_sense.subitize": [],
      "operations.join_separate_10": ["number_sense.cardinality"],
      "operations.story_problems_10": ["operations.join_separate_10"],
      "operations.number_bonds_10": ["operations.join_separate_10"],
      "fluency.within_5": ["operations.number_bonds_10"],
      "equality.unknown_position": ["equality.relation"],
    });
    expect(SKILL_DAG["fluency.count_on"]).toBeUndefined(); // moves to Wave 1b with its only kind (#38)
    // The gateways are unchanged: the four checkpoints placement probes.
    expect(Object.values(SKILL_DAG).filter((n) => n.gateway).map((n) => n.id)).toEqual([
      "number_sense.count",
      "fluency.add_within_20",
      "place_value.two_digit",
      "equality.relation",
    ]);
  });
});
