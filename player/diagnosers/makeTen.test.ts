import { describe, it, expect } from "vitest";
import { diagnoseMakeTen, PRODUCIBLE_MAKE_TEN } from "./makeTen";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"make_ten">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- make_ten (addend 7, complement 3) ----
  {
    name: "maketen filled-to-ten-total (answered 10)",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 10 },
    expected: "maketen.filled-to-ten-total",
  },
  {
    name: "maketen repeated-addend (answered the addend)",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 7 },
    expected: "maketen.repeated-addend",
  },
  {
    name: "maketen off-by-one (complement 3, answered 4)",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 4 },
    expected: "maketen.off-by-one",
  },
  {
    name: "maketen unclassifiable",
    activity: { ...base, id: "mt", type: "make_ten", addend: 7 },
    answer: { kind: "count", value: 1 },
    expected: undefined,
  },
  // ---- the off-by-one is measured from the missing part of the item's own whole (8 = 5 + 3) ----
  {
    name: "maketen off-by-one against the whole's missing part (whole 8, part 3, answered 4)",
    activity: { ...base, id: "mt8", type: "make_ten", whole: 8, addend: 5 },
    answer: { kind: "count", value: 4 },
    expected: "maketen.off-by-one",
  },
  {
    name: "not an off-by-one against ten's missing part (whole 8: answered 6 is 10 - 5 + 1)",
    activity: { ...base, id: "mt8", type: "make_ten", whole: 8, addend: 5 },
    answer: { kind: "count", value: 6 },
    expected: undefined,
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseMakeTen(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_MAKE_TEN", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_MAKE_TEN[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });
});
