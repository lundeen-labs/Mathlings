import { describe, it, expect } from "vitest";
import { diagnoseTenFrame, PRODUCIBLE_TEN_FRAME } from "./tenFrame";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"ten_frame_build">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- ten_frame_build (target 7) ----
  {
    name: "tenframe off-by-one (6 vs 7)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 6 },
    expected: "tenframe.off-by-one",
  },
  {
    name: "tenframe off-by-one (8 vs 7)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 8 },
    expected: "tenframe.off-by-one",
  },
  {
    name: "tenframe frame-confusion (+10)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 17 },
    expected: "tenframe.frame-confusion",
  },
  {
    name: "tenframe frame-confusion (-10)",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 13, frames: 2 },
    answer: { kind: "count", value: 3 },
    expected: "tenframe.frame-confusion",
  },
  {
    name: "tenframe unclassifiable",
    activity: { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 },
    answer: { kind: "count", value: 2 },
    expected: undefined,
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseTenFrame(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_TEN_FRAME", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_TEN_FRAME[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });
});
