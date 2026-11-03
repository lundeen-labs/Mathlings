import { describe, it, expect } from "vitest";
import { factHints } from "./fact";

describe("the narrowed rung scaffolds without stating the answer", () => {
  it("an addition fact with a zero gets a worked example that has something to show", () => {
    const steps = factHints({ id: "f", skills: ["fluency.add_within_20"], cpa: "abstract", promptAudio: "a", type: "fact_recall", fact: [0, "+", 5] }).worked.workedExample!.steps;
    expect(steps.join(" ")).not.toMatch(/: \./);
    expect(steps.join(" ")).toContain("zero changes nothing");
  });
});
