import { describe, it, expect } from "vitest";
import { diagnoseBaseTen, PRODUCIBLE_BASE_TEN } from "./baseTen";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"base_ten_compose">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- base_ten_compose (value 34) ----
  {
    name: "baseten tens-ones-swapped (3/4 swapped → 43 read as ones*10+tens)",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34 },
    answer: { kind: "compose", tens: 4, ones: 3 },
    expected: "baseten.tens-ones-swapped",
  },
  {
    name: "baseten miscounted-ones (correct tens, wrong ones)",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34 },
    answer: { kind: "compose", tens: 3, ones: 6 },
    expected: "baseten.miscounted-ones",
  },
  {
    name: "baseten miscounted-tens (wrong tens)",
    activity: { ...base, id: "bt", type: "base_ten_compose", value: 34 },
    answer: { kind: "compose", tens: 5, ones: 4 },
    expected: "baseten.miscounted-tens",
  },
  // ---- base_ten_compose:bundle (Bamboo Bundler, value 23): the same misses, in its own words ----
  {
    name: "bundle tens-ones-swapped (3 tens and 2 ones for 23)",
    activity: { ...base, id: "base_ten_compose:bundle-23", type: "base_ten_compose", variant: "bundle", value: 23, supply: { rods: 0, units: 33 } },
    answer: { kind: "compose", tens: 3, ones: 2 },
    expected: "baseten.bundle-tens-ones-swapped",
  },
  {
    name: "bundle miscounted-ones (2 tens right, 5 ones left over)",
    activity: { ...base, id: "base_ten_compose:bundle-23", type: "base_ten_compose", variant: "bundle", value: 23, supply: { rods: 0, units: 33 } },
    answer: { kind: "compose", tens: 2, ones: 5 },
    expected: "baseten.bundle-miscounted-ones",
  },
  {
    name: "bundle miscounted-tens (1 ten tied)",
    activity: { ...base, id: "base_ten_compose:bundle-23", type: "base_ten_compose", variant: "bundle", value: 23, supply: { rods: 0, units: 33 } },
    answer: { kind: "compose", tens: 1, ones: 3 },
    expected: "baseten.bundle-miscounted-tens",
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseBaseTen(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_BASE_TEN", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_BASE_TEN[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });
});
