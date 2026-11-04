import { describe, it, expect } from "vitest";
import { diagnoseBalance, PRODUCIBLE_BALANCE } from "./balance";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import { CONTENT } from "../../content/index";
import { answerKey, type Answer } from "../kernel";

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
  // ---- an unknown operand: 3 + 5 = 5 + ? (the box is 3) ----
  {
    name: "equality off-by-one measured from the unknown operand (box 3, answered 4)",
    activity: {
      ...base,
      id: "bt",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 5 },
      right: { left: 5, op: "+", right: 3 },
      missing: "right",
      unknown: "right",
    },
    answer: { kind: "count", value: 4 },
    expected: "equality.off-by-one",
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

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_BALANCE", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_BALANCE[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });

  it("on a real default item every wrong count is the count slip or nothing, never the equals-sign reading", () => {
    // One side is a number and the other its expression, so the expression's sum is the key: answering it is right.
    const items = CONTENT.filter((a): a is ActivityOf<"balance_equation"> => kindKey(a) === "balance_equation:default");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      const key = answerKey(item);
      for (let value = 0; value <= 20; value++) {
        if (value === key) continue; // the right answer is never diagnosed
        const tag = diagnoseBalance(item, { kind: "count", value });
        expect(tag, `${item.id} answered ${value}`).toBe(Math.abs(value - key) === 1 ? "equality.off-by-one" : undefined);
      }
    }
    expect(PRODUCIBLE_BALANCE["balance_equation:default"]).toEqual(["equality.off-by-one"]);
  });
});
