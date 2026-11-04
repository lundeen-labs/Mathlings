import { describe, it, expect } from "vitest";
import { diagnoseCompare, PRODUCIBLE_COMPARE } from "./compare";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"compare_quantity">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- compare_quantity ----
  {
    name: "compare chose-fewer (a=8 b=5, chose b)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 8, b: 5 },
    answer: { kind: "choice", value: "b" },
    expected: "compare.chose-fewer",
  },
  {
    name: "compare chose-fewer (a=3 b=9, chose a)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 3, b: 9 },
    answer: { kind: "choice", value: "a" },
    expected: "compare.chose-fewer",
  },
  {
    name: "compare false-equal (a=8 b=5, chose equal)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 8, b: 5 },
    answer: { kind: "choice", value: "equal" },
    expected: "compare.false-equal",
  },
  {
    name: "compare missed-equal (a=5 b=5, chose a)",
    activity: { ...base, id: "cq", type: "compare_quantity", a: 5, b: 5 },
    answer: { kind: "choice", value: "a" },
    expected: "compare.missed-equal",
  },
  // ---- Number Showdown: the same misses on numeral cards, with numeral-card tags ----
  {
    name: "numerals: chose the smaller number (7 and 9, chose 7)",
    activity: { ...base, id: "cn", type: "compare_quantity", variant: "numerals", a: 7, b: 9 },
    answer: { kind: "choice", value: "a" },
    expected: "compare.chose-smaller-number",
  },
  {
    name: "numerals: called different numbers the same (5 and 1, chose Same)",
    activity: { ...base, id: "cn", type: "compare_quantity", variant: "numerals", a: 5, b: 1 },
    answer: { kind: "choice", value: "equal" },
    expected: "compare.false-equal-numbers",
  },
  {
    name: "numerals: missed that they are the same (3 and 3, chose 3 on the left)",
    activity: { ...base, id: "cn", type: "compare_quantity", variant: "numerals", a: 3, b: 3 },
    answer: { kind: "choice", value: "a" },
    expected: "compare.missed-equal",
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseCompare(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_COMPARE", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_COMPARE[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });
});
