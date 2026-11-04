import { describe, it, expect } from "vitest";
import { diagnoseTenFrame, PRODUCIBLE_TEN_FRAME } from "./tenFrame";
import { diagnose } from "../diagnose";
import { gradeAnswer } from "../kernel";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";
import { CONTENT } from "../../content";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"ten_frame_build">;
  answer: Answer;
  expected: string | undefined;
}

const count = (value: number): Answer => ({ kind: "count", value });
const scatter7: ActivityOf<"ten_frame_build"> = { ...base, id: "s7", type: "ten_frame_build", variant: "scatter", target: 7, frames: 1, scatterSeed: 71 };
const more4: ActivityOf<"ten_frame_build"> = { ...base, id: "m4", type: "ten_frame_build", variant: "fill_to", prefill: 4, target: 5, frames: 1 };
const less6: ActivityOf<"ten_frame_build"> = { ...base, id: "l6", type: "ten_frame_build", variant: "fill_to", prefill: 6, target: 5, frames: 1 };
const join43: ActivityOf<"ten_frame_build"> = { ...base, id: "j", type: "ten_frame_build", variant: "join", prefill: 4, target: 7, frames: 1 };
const join23: ActivityOf<"ten_frame_build"> = { ...base, id: "j2", type: "ten_frame_build", variant: "join", prefill: 2, target: 5, frames: 1 };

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
  // ---- Firefly Count (7 fireflies): over the count is counting twice, under it is missing some ----
  { name: "scatter double-counted (8 vs 7)", activity: scatter7, answer: count(8), expected: "count.double-counted" },
  { name: "scatter double-counted (9 vs 7)", activity: scatter7, answer: count(9), expected: "count.double-counted" },
  { name: "scatter skipped (6 vs 7)", activity: scatter7, answer: count(6), expected: "count.skipped" },
  { name: "scatter skipped (5 vs 7)", activity: scatter7, answer: count(5), expected: "count.skipped" },
  { name: "scatter far over is a guess, not a slip (10 vs 7)", activity: scatter7, answer: count(10), expected: undefined },
  { name: "scatter far under is a guess, not a slip (2 vs 7)", activity: scatter7, answer: count(2), expected: undefined },
  { name: "scatter never reads a frame off (17 vs 7)", activity: scatter7, answer: count(17), expected: undefined },
  // ---- One More Banana: the start left as it was, the other way, one off ----
  { name: "fill_to no change (4 for one more than 4)", activity: more4, answer: count(4), expected: "onemore.no-change" },
  { name: "fill_to wrong direction (3 for one more than 4)", activity: more4, answer: count(3), expected: "onemore.wrong-direction" },
  { name: "fill_to off by one (6 for one more than 4)", activity: more4, answer: count(6), expected: "tenframe.off-by-one" },
  { name: "fill_to no change (6 for one less than 6)", activity: less6, answer: count(6), expected: "onemore.no-change" },
  { name: "fill_to wrong direction (7 for one less than 6)", activity: less6, answer: count(7), expected: "onemore.wrong-direction" },
  { name: "fill_to off by one (4 for one less than 6)", activity: less6, answer: count(4), expected: "tenframe.off-by-one" },
  { name: "fill_to unclassifiable (9)", activity: more4, answer: count(9), expected: undefined },
  // ---- Hop On the Log: the start put on again, one off ----
  { name: "join repeated start (4 + 4 for 4 + 2)", activity: { ...join43, id: "j42", target: 6 }, answer: count(8), expected: "join.repeated-start" },
  { name: "join one off wins where the start again is also one over (8 for 4 + 3)", activity: join43, answer: count(8), expected: "tenframe.off-by-one" },
  { name: "join off by one (6 for 4 + 3)", activity: join43, answer: count(6), expected: "tenframe.off-by-one" },
  // 2 + 2 is also one under 2 + 3: either slip explains it, so it gets the correction true of both.
  { name: "join one off wins where the start again is also one off (4 for 2 + 3)", activity: join23, answer: count(4), expected: "tenframe.off-by-one" },
  { name: "join one off wins above the total too (6 for 3 + 2)", activity: { ...join23, id: "j32", prefill: 3 }, answer: count(6), expected: "tenframe.off-by-one" },
  { name: "join repeated start (2 + 2 for 2 + 5)", activity: { ...join23, id: "j25", target: 7 }, answer: count(4), expected: "join.repeated-start" },
  { name: "join unclassifiable (1 for 4 + 3)", activity: join43, answer: count(1), expected: undefined },
  // 2 on a log of one is one frog put on (the addend miscounted), not the start put on again.
  { name: "join from one: 2 for 1 + 5 is not the start again", activity: { ...join23, id: "j15", prefill: 1, target: 6 }, answer: count(2), expected: undefined },
  { name: "join from one: 2 for 1 + 9 is not the start again", activity: { ...join23, id: "j19", prefill: 1, target: 10 }, answer: count(2), expected: undefined },
  { name: "join from two: 4 for 2 + 6 is the start again", activity: { ...join23, id: "j26", target: 8 }, answer: count(4), expected: "join.repeated-start" },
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

  it("the table reaches every tag each Wave 1a kind declares", () => {
    for (const kind of ["ten_frame_build:scatter", "ten_frame_build:fill_to", "ten_frame_build:join"] as const) {
      const reached = new Set(rows.filter((r) => kindKey(r.activity) === kind && r.expected).map((r) => r.expected));
      expect([...reached].sort(), kind).toEqual([...PRODUCIBLE_TEN_FRAME[kind]].sort());
    }
  });

  it("only diagnoses a count", () => {
    expect(diagnoseTenFrame(scatter7, { kind: "position", value: 8 })).toBeUndefined();
    expect(diagnoseTenFrame(more4, { kind: "choice", value: "a" })).toBeUndefined();
  });

  it("every real item of the three kinds reaches each of its kind's tags through gradeAnswer", () => {
    for (const kind of ["ten_frame_build:scatter", "ten_frame_build:fill_to", "ten_frame_build:join"] as const) {
      const tags = new Set<string>();
      for (const item of CONTENT.filter((c) => kindKey(c) === kind)) {
        for (let v = 0; v <= 21; v++) {
          const grade = gradeAnswer(item, count(v));
          if (grade.misconceptionTag) tags.add(grade.misconceptionTag);
        }
      }
      expect([...tags].sort(), kind).toEqual([...PRODUCIBLE_TEN_FRAME[kind]].sort());
    }
  });
});
