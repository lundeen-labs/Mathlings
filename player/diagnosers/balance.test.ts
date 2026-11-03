import { describe, it, expect } from "vitest";
import { diagnoseBalance, PRODUCIBLE_BALANCE } from "./balance";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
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
  {
    name: "equality operator-on-equals with an unknown operand (answered the side's total, 8)",
    activity: {
      ...base,
      id: "bt",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 5 },
      right: { left: 5, op: "+", right: 3 },
      missing: "right",
      unknown: "right",
    },
    answer: { kind: "count", value: 8 },
    expected: "equality.operator-on-equals",
  },
];

// ---- Swap Sides: 3 + 5 = 5 + ? (the box is 3) ----
const swap: ActivityOf<"balance_equation"> = {
  ...base,
  id: "balance_equation:turnaround-3+5-rr",
  type: "balance_equation",
  variant: "turnaround",
  left: { left: 3, op: "+", right: 5 },
  right: { left: 5, op: "+", right: 3 },
  missing: "right",
  unknown: "right",
};
rows.push(
  { name: "swap sides: the number beside the box put in again (5)", activity: swap, answer: { kind: "count", value: 5 }, expected: "properties.turnaround-unknown" },
  { name: "swap sides: the sum in the box (8)", activity: swap, answer: { kind: "count", value: 8 }, expected: "equality.operator-on-equals" },
  { name: "swap sides: one off (2)", activity: swap, answer: { kind: "count", value: 2 }, expected: "equality.off-by-one" },
  { name: "swap sides: unclassifiable (7)", activity: swap, answer: { kind: "count", value: 7 }, expected: undefined },
  {
    name: "swap sides: the number beside the box wins over the off-by-one it also is (2 + 3 = 3 + ?, answered 3)",
    activity: { ...swap, id: "t23", left: { left: 2, op: "+", right: 3 }, right: { left: 3, op: "+", right: 2 } },
    answer: { kind: "count", value: 3 },
    expected: "properties.turnaround-unknown",
  },
);

// ---- Mystery Stone, with + and −, the box in each operand place ----
const mystery = (left: ActivityOf<"balance_equation">["left"], right: ActivityOf<"balance_equation">["right"], missing: "left" | "right", unknown: "left" | "right"): ActivityOf<"balance_equation"> => ({
  ...base,
  id: "balance_equation:any_slot-probe",
  type: "balance_equation",
  variant: "any_slot",
  left,
  right,
  missing,
  unknown,
});
const plusRight = mystery({ left: 3, op: "+", right: 5 }, 8, "left", "right"); // 3 + ? = 8, box 5
const plusLeft = mystery(8, { left: 3, op: "+", right: 5 }, "right", "left"); // 8 = ? + 5, box 3
const takeRight = mystery({ left: 8, op: "-", right: 3 }, 5, "left", "right"); // 8 − ? = 5, box 3
const takeLeft = mystery({ left: 8, op: "-", right: 3 }, 5, "left", "left"); // ? − 3 = 5, box 8
rows.push(
  { name: "mystery 3 + ? = 8: added the two numbers shown (11)", activity: plusRight, answer: { kind: "count", value: 11 }, expected: "equality.wrong-operation" },
  { name: "mystery 3 + ? = 8: the total in the box (8)", activity: plusRight, answer: { kind: "count", value: 8 }, expected: "equality.operator-on-equals" },
  { name: "mystery 3 + ? = 8: one off (4)", activity: plusRight, answer: { kind: "count", value: 4 }, expected: "equality.off-by-one" },
  { name: "mystery 3 + ? = 8: unclassifiable (1)", activity: plusRight, answer: { kind: "count", value: 1 }, expected: undefined },
  { name: "mystery 8 = ? + 5: added the two numbers shown (13)", activity: plusLeft, answer: { kind: "count", value: 13 }, expected: "equality.wrong-operation" },
  { name: "mystery 8 − ? = 5: added instead of taking away (13)", activity: takeRight, answer: { kind: "count", value: 13 }, expected: "equality.wrong-operation" },
  { name: "mystery 8 − ? = 5: the total in the box (5)", activity: takeRight, answer: { kind: "count", value: 5 }, expected: "equality.operator-on-equals" },
  { name: "mystery ? − 3 = 5: took away instead of putting back (2)", activity: takeLeft, answer: { kind: "count", value: 2 }, expected: "equality.wrong-operation" },
  { name: "mystery ? − 3 = 5: one off (7)", activity: takeLeft, answer: { kind: "count", value: 7 }, expected: "equality.off-by-one" },
  { name: "mystery: a non-count answer gets no tag", activity: plusRight, answer: { kind: "partition", parts: [3, 5] }, expected: undefined },
);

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

  it("reaches every tag Swap Sides and Mystery Stone declare (each one has a row above)", () => {
    for (const kind of ["balance_equation:turnaround", "balance_equation:any_slot"] as const) {
      const reached = new Set(rows.filter((r) => kindKey(r.activity) === kind).map((r) => r.expected));
      for (const tag of PRODUCIBLE_BALANCE[kind]) expect(reached.has(tag), `${kind} ${tag}`).toBe(true);
    }
  });
});
