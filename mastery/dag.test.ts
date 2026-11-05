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

  // Invariant 7 (docs/curriculum/architecture.md §5.1): every skill names the standards it teaches.
  const STANDARD = /^((K|1|2)\.(CC|OA|NBT|MD|G)\.\d+[a-d]?|P-MATH \d+)$/;

  it("gives every skill at least one standard, each a CCSS K-2 code or a PreK P-MATH code", () => {
    for (const node of Object.values(SKILL_DAG)) {
      expect(node.standards.length, node.id).toBeGreaterThan(0);
      for (const code of node.standards) expect(code, node.id).toMatch(STANDARD);
      expect(new Set(node.standards).size, node.id).toBe(node.standards.length);
    }
  });

  it("files every skill under the domain and grade its standards give", () => {
    for (const node of Object.values(SKILL_DAG)) {
      const ccss = node.standards.filter((c) => !c.startsWith("P-MATH"));
      if (ccss.length > 0) expect(ccss.map((c) => c.split(".")[1]), node.id).toContain(node.domain); // a CCSS code in the skill's own domain
      // A PreK code makes the skill PreK; otherwise its grade is its earliest CCSS grade.
      const grade = node.standards.some((c) => c.startsWith("P-MATH")) ? "PK" : [...ccss.map((c) => c.split(".")[0])].sort((a, b) => (a === "K" ? -1 : b === "K" ? 1 : Number(a) - Number(b)))[0];
      expect(node.grade, node.id).toBe(grade);
    }
  });

  it("rejects what is not a standard", () => {
    for (const bad of ["K.CC", "3.OA.1", "K.cc.4", "P-MATH", "K.CC.4e", "1.NBT.2 "]) expect(bad).not.toMatch(STANDARD);
    for (const good of ["K.CC.4b", "1.OA.6", "2.MD.8", "P-MATH 2", "P-MATH 9", "K.MD.2"]) expect(good).toMatch(STANDARD);
    expect(SKILL_DAG["measurement.attributes"].standards).toContain("P-MATH 9"); // the first PreK measurement code
  });

  it("holds the Wave 1b skills with the doc's edges, keeping only the two that must differ", () => {
    // docs/curriculum/delivery/wave-1b.md E3: count_on, doubles_near and attributes join; add_within_20 <- count_on
    // and within_5 <- subitize are restored. compare_numerals <- compare stays interim (numerals_20 is not charted)
    // and unknown_position <- relation stays (its other prerequisite is a Coral Reef skill).
    const edges = Object.fromEntries(Object.values(SKILL_DAG).map((n) => [n.id, n.prerequisites]));
    expect(edges).toEqual({
      "number_sense.count": [],
      "number_sense.cardinality": ["number_sense.count"],
      "number_sense.compare": ["number_sense.cardinality"],
      "fluency.make_ten": ["number_sense.cardinality", "operations.number_bonds_10"],
      "fluency.add_within_20": ["fluency.make_ten", "fluency.count_on"],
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
      "fluency.within_5": ["operations.number_bonds_10", "number_sense.subitize"],
      "equality.unknown_position": ["equality.relation"],
      "fluency.count_on": ["number_sense.count_sequence", "operations.join_separate_10"],
      "fluency.doubles_near": ["fluency.count_on"],
      "measurement.attributes": [],
    });
    // The three new skills, as the contract names them.
    expect(["fluency.count_on", "fluency.doubles_near", "measurement.attributes"].map((id) => {
      const { label, domain, grade, standards, topic } = SKILL_DAG[id];
      return { id, label, domain, grade, standards, topic };
    })).toEqual([
      { id: "fluency.count_on", label: "Count on from the bigger number", domain: "OA", grade: "1", standards: ["1.OA.5"], topic: "Counting on" },
      { id: "fluency.doubles_near", label: "Doubles and near doubles", domain: "OA", grade: "1", standards: ["1.OA.6"], topic: "Doubles" },
      { id: "measurement.attributes", label: "Heavier and lighter", domain: "MD", grade: "PK", standards: ["P-MATH 9", "K.MD.1", "K.MD.2"], topic: "Heavier & lighter" },
    ]);
    // The gateways are unchanged: the four checkpoints placement probes.
    expect(Object.values(SKILL_DAG).filter((n) => n.gateway).map((n) => n.id)).toEqual([
      "number_sense.count",
      "fluency.add_within_20",
      "place_value.two_digit",
      "equality.relation",
    ]);
  });
});
