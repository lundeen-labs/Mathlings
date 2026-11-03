import { describe, it, expect } from "vitest";
import { diagnoseBalance } from "./balance";
import { diagnose, PRODUCIBLE_TAGS } from "../diagnose";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"balance_equation">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- balance_equation ----
  {
    // missing left; visible Expr side sums to 7 but relational answer is 2.
    // Child types 7 (computed the sum) → operator-on-equals.
    name: "equality operator-on-equals (computed the sum)",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 2,
      missing: "left",
    },
    answer: { kind: "count", value: 7 },
    expected: "equality.operator-on-equals",
  },
  {
    name: "equality off-by-one (correct 7, answered 8)",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    },
    answer: { kind: "count", value: 8 },
    expected: "equality.off-by-one",
  },
  {
    name: "balance unclassifiable",
    activity: {
      ...base,
      id: "be",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
    },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseBalance(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected balance_equation tag in the table is declared in PRODUCIBLE_TAGS", () => {
    const declared = new Set(PRODUCIBLE_TAGS.balance_equation);
    for (const row of rows) {
      if (row.expected) expect(declared.has(row.expected), row.expected).toBe(true);
    }
  });
});
