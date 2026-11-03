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
  // ---- Under the Leaf: 8 in all, 5 in sight, 3 hiding ----
  ...(
    [
      ["the whole taken for the hidden part (answered 8)", 8, "bond.part-as-whole"],
      ["the part in sight said again (answered 5)", 5, "bond.repeated-part"],
      ["one too many (answered 4)", 4, "bond.off-by-one"],
      ["one too few (answered 2)", 2, "bond.off-by-one"],
      ["so many that the parts pass the whole (answered 6)", 6, "bond.parts-exceed-whole"],
      ["more than the whole (answered 9)", 9, "bond.parts-exceed-whole"],
      ["none on the leaf (answered 0)", 0, undefined],
    ] as const
  ).map(([what, value, expected]): Row => ({
    name: `under the leaf: ${what}`,
    activity: { ...base, id: "make_ten:hidden-8-5", type: "make_ten", variant: "hidden", whole: 8, addend: 5 },
    answer: { kind: "count", value },
    expected,
  })),
  {
    name: "under the leaf: the part in sight beats the off-by-one it also is (5 in all, 3 in sight, answered 3)",
    activity: { ...base, id: "make_ten:hidden-5-3", type: "make_ten", variant: "hidden", whole: 5, addend: 3 },
    answer: { kind: "count", value: 3 },
    expected: "bond.repeated-part",
  },
  {
    name: "under the leaf: never the make-ten tags, even for a whole of ten (answered 10)",
    activity: { ...base, id: "make_ten:hidden-10-6", type: "make_ten", variant: "hidden", whole: 10, addend: 6 },
    answer: { kind: "count", value: 10 },
    expected: "bond.part-as-whole",
  },
  // ---- Coconut Spill: 7 in all, shown 3 and 4 ----
  ...(
    [
      ["the shown split again", [3, 4], "bond.repeated-split"],
      ["the shown split turned round", [4, 3], "bond.repeated-split"],
      ["every coconut in the left shell", [7, 0], "bond.part-as-whole"],
      ["every coconut in the right shell", [0, 7], "bond.part-as-whole"],
      ["one coconut left on the sand", [2, 4], "bond.off-by-one"],
      ["several coconuts left on the sand", [1, 2], undefined],
      ["more coconuts than there are (the board cannot)", [5, 5], undefined],
      ["three parts", [1, 2, 4], undefined],
    ] as const
  ).map(([what, parts, expected]): Row => ({
    name: `coconut spill: ${what}`,
    activity: { ...base, id: "make_ten:spill-7-3", type: "make_ten", variant: "spill", whole: 7, addend: 3 },
    answer: { kind: "partition", parts: [...parts] },
    expected,
  })),
  {
    name: "coconut spill: a count is not a split, so it gets no tag",
    activity: { ...base, id: "make_ten:spill-7-3", type: "make_ten", variant: "spill", whole: 7, addend: 3 },
    answer: { kind: "count", value: 3 },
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

  it("reaches every tag each kind declares (each one has a row above)", () => {
    for (const kind of Object.keys(PRODUCIBLE_MAKE_TEN) as (keyof typeof PRODUCIBLE_MAKE_TEN)[]) {
      const reached = new Set(rows.filter((r) => kindKey(r.activity) === kind).map((r) => r.expected));
      for (const tag of PRODUCIBLE_MAKE_TEN[kind]) expect(reached.has(tag), `${kind} ${tag}`).toBe(true);
    }
  });
});
