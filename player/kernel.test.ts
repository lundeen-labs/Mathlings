import { describe, it, expect } from "vitest";
import { gradeAnswer } from "./kernel";
import type { Activity } from "../core/types";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

describe("gradeAnswer", () => {
  it("grades ten_frame_build by count == target", () => {
    const a: Activity = { ...base, id: "1", type: "ten_frame_build", target: 7, frames: 1 };
    expect(gradeAnswer(a, { kind: "count", value: 7 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 6 }).correct).toBe(false);
    expect(gradeAnswer(a, { kind: "position", value: 7 }).correct).toBe(false);
  });

  it("grades make_ten as the complement of the addend", () => {
    const a: Activity = { ...base, id: "2", type: "make_ten", addend: 7 };
    expect(gradeAnswer(a, { kind: "count", value: 3 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 7 }).correct).toBe(false);
  });

  it("grades compare_quantity choice", () => {
    const a: Activity = { ...base, id: "3", type: "compare_quantity", a: 8, b: 5 };
    expect(gradeAnswer(a, { kind: "choice", value: "a" }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "choice", value: "b" }).correct).toBe(false);
    const eq: Activity = { ...base, id: "4", type: "compare_quantity", a: 5, b: 5 };
    expect(gradeAnswer(eq, { kind: "choice", value: "equal" }).correct).toBe(true);
  });

  it("grades base_ten_compose by tens*10+ones", () => {
    const a: Activity = { ...base, id: "5", type: "base_ten_compose", value: 34 };
    expect(gradeAnswer(a, { kind: "compose", tens: 3, ones: 4 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "compose", tens: 4, ones: 3 }).correct).toBe(false);
  });

  it("grades number_line_jump by landing position", () => {
    const a: Activity = { ...base, id: "6", type: "number_line_jump", start: 2, target: 9 };
    expect(gradeAnswer(a, { kind: "position", value: 9 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "position", value: 8 }).correct).toBe(false);
  });

  it("grades fact_recall arithmetic", () => {
    const add: Activity = { ...base, id: "7", type: "fact_recall", fact: [6, "+", 7] };
    expect(gradeAnswer(add, { kind: "count", value: 13 }).correct).toBe(true);
    const sub: Activity = { ...base, id: "8", type: "fact_recall", fact: [9, "-", 4] };
    expect(gradeAnswer(sub, { kind: "count", value: 5 }).correct).toBe(true);
    expect(gradeAnswer(sub, { kind: "count", value: 13 }).correct).toBe(false);
  });

  it("grades balance_equation against the hidden side value", () => {
    // 3 + 4 = 7 ; right side hidden, answer key is 7
    const a: Activity = {
      ...base, id: "9", type: "balance_equation",
      left: { left: 3, op: "+", right: 4 }, right: 7, missing: "right",
    };
    expect(gradeAnswer(a, { kind: "count", value: 7 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 8 }).correct).toBe(false);
  });

  it("attaches a misconception tag to a wrong answer (and none to a correct one)", () => {
    const tf: Activity = { ...base, id: "10", type: "ten_frame_build", target: 7, frames: 1 };
    expect(gradeAnswer(tf, { kind: "count", value: 6 })).toEqual({
      correct: false,
      misconceptionTag: "tenframe.off-by-one",
    });
    expect(gradeAnswer(tf, { kind: "count", value: 7 }).misconceptionTag).toBeUndefined();

    const bt: Activity = { ...base, id: "11", type: "base_ten_compose", value: 34 };
    expect(gradeAnswer(bt, { kind: "compose", tens: 4, ones: 3 }).misconceptionTag).toBe(
      "baseten.tens-ones-swapped",
    );

    const fr: Activity = { ...base, id: "12", type: "fact_recall", fact: [9, "-", 4] };
    expect(gradeAnswer(fr, { kind: "count", value: 13 }).misconceptionTag).toBe(
      "fact.added-not-subtracted",
    );
    expect(gradeAnswer(fr, { kind: "count", value: 5 }).misconceptionTag).toBeUndefined();
  });
});
