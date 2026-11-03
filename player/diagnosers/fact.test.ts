import { describe, it, expect } from "vitest";
import { diagnoseFact, PRODUCIBLE_FACT } from "./fact";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"fact_recall">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- fact_recall ----
  {
    name: "fact count-on-error (6+7=13, answered 14)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [6, "+", 7] },
    answer: { kind: "count", value: 14 },
    expected: "fact.count-on-error",
  },
  {
    name: "fact returned-addend (6+7, answered 6)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [6, "+", 7] },
    answer: { kind: "count", value: 6 },
    expected: "fact.returned-addend",
  },
  {
    name: "fact added-not-subtracted (9-4=5, answered 13)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [9, "-", 4] },
    answer: { kind: "count", value: 13 },
    expected: "fact.added-not-subtracted",
  },
  {
    name: "fact off-by-one subtraction (9-4=5, answered 6)",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [9, "-", 4] },
    answer: { kind: "count", value: 6 },
    expected: "fact.off-by-one",
  },
  {
    name: "fact unclassifiable",
    activity: { ...base, id: "fr", type: "fact_recall", fact: [6, "+", 7] },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseFact(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_FACT", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_FACT[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });
});
