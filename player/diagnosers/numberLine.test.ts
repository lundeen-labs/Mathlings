import { describe, it, expect } from "vitest";
import { diagnoseNumberLine } from "./numberLine";
import { diagnose, PRODUCIBLE_TAGS } from "../diagnose";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"number_line_jump">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- number_line_jump ----
  {
    name: "numberline didnt-move (landed on start)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 2 },
    expected: "numberline.didnt-move",
  },
  {
    name: "numberline off-by-one (target 9, landed 10)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 10 },
    expected: "numberline.off-by-one",
  },
  {
    name: "numberline added-not-subtracted (start 8, step -3, landed 11)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 8, target: 5, step: -3 },
    answer: { kind: "position", value: 11 },
    expected: "numberline.added-not-subtracted",
  },
  {
    name: "numberline wrong-direction (forward target, moved backward)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 0 },
    expected: "numberline.wrong-direction",
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseNumberLine(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected number_line_jump tag in the table is declared in PRODUCIBLE_TAGS", () => {
    const declared = new Set(PRODUCIBLE_TAGS.number_line_jump);
    for (const row of rows) {
      if (row.expected) expect(declared.has(row.expected), row.expected).toBe(true);
    }
  });
});
