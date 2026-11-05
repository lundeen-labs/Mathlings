/**
 * Invariant 3 (docs/curriculum/architecture.md §5.1, "accept every correct form; never a dead end"): for
 * every item and every answer a child could commit, the grader agrees with an oracle that only does the
 * item's arithmetic (`player/answerSpace.ts`). The same sweep checks diagnosis closure from below: a
 * wrong answer's tag is always one its kind declares, and every tag a kind declares is produced by some
 * wrong answer of one of its items.
 */

import { describe, it, expect } from "vitest";
import { CONTENT } from "../content/index";
import { PRODUCIBLE_TAGS, producibleTags } from "../content/kinds";
import { kindKey, type KindKey } from "../core/kind";
import type { Activity } from "../core/types";
import { lineMax } from "../manipulatives/numberLineLayout";
import { answerSpace, isCorrectByMath } from "./answerSpace";
import { gradeAnswer, type Answer } from "./kernel";
import { ANOTHER_WAY, COUNT_ON, DOUBLE, HEAVIER, SPOTS, TRUE_FALSE, WAVE_1B_SAMPLES } from "./wave1bSamples";

const base = { id: "probe", skills: ["x"], cpa: "concrete" as const, promptAudio: "p" };

describe("the grader agrees with the arithmetic", () => {
  it("for every item and every answer in its space", () => {
    const disagreements: string[] = [];
    for (const item of CONTENT) {
      for (const answer of answerSpace(item)) {
        if (gradeAnswer(item, answer).correct !== isCorrectByMath(item, answer)) disagreements.push(`${item.id} ${JSON.stringify(answer)}`);
      }
    }
    expect(disagreements).toEqual([]);
  });

  it("never leaves a dead end: every item has a right answer in its space", () => {
    const dead = CONTENT.filter((item) => !answerSpace(item).some((a) => isCorrectByMath(item, a)));
    expect(dead.map((i) => i.id)).toEqual([]);
  });

  it("for Wave 1b's eight kinds too (synthetic items until their packages ship them), with a right answer for each", () => {
    for (const item of WAVE_1B_SAMPLES) {
      const space = answerSpace(item);
      const disagreements = space.filter((answer) => gradeAnswer(item, answer).correct !== isCorrectByMath(item, answer));
      expect(disagreements.map((a) => JSON.stringify(a)), item.id).toEqual([]);
      expect(space.some((a) => isCorrectByMath(item, a)), `${item.id} has a right answer`).toBe(true);
    }
  });

  it("sweeps the new answer shapes: every spots card, every start of a count on, the judge verdicts", () => {
    const matches = answerSpace(SPOTS).filter((a) => a.kind === "match");
    expect(matches).toEqual([0, 1, 2, 3].map((option) => ({ kind: "match", option })));
    expect(matches.filter((a) => isCorrectByMath(SPOTS, a))).toEqual([{ kind: "match", option: 2 }]); // the card with 5 spots
    // Count On: every landing from every start on the line, and the right sum is right from any of them.
    const started = answerSpace(COUNT_ON).filter((a) => a.kind === "position" && a.from !== undefined);
    expect(started.length).toBe(21 * 21); // 0..20, from 0..20
    expect(started.filter((a) => isCorrectByMath(COUNT_ON, a)).length).toBe(21);
    // Another Way to Build: 2 tens and 14 ones is in the space and right; the usual 3 tens and 4 ones is not.
    expect(isCorrectByMath(ANOTHER_WAY, { kind: "compose", tens: 2, ones: 14 })).toBe(true);
    expect(isCorrectByMath(ANOTHER_WAY, { kind: "compose", tens: 3, ones: 4 })).toBe(false);
    expect(answerSpace(ANOTHER_WAY)).toContainEqual({ kind: "compose", tens: 2, ones: 14 });
    // The judges: "3 + 4 = 7 + 2" tips right; a basket of 3 against a sack of 1 asked "lighter" is the right one.
    expect(isCorrectByMath(TRUE_FALSE, { kind: "choice", value: "b" })).toBe(true);
    expect(isCorrectByMath(HEAVIER, { kind: "choice", value: "b" })).toBe(true);
    expect(isCorrectByMath({ ...HEAVIER, ask: "heavier" }, { kind: "choice", value: "a" })).toBe(true);
    expect(isCorrectByMath({ ...HEAVIER, right: 3 }, { kind: "choice", value: "equal" })).toBe(true);
    // Pond Reflection: the sum of its addends.
    expect(isCorrectByMath(DOUBLE, { kind: "count", value: 7 })).toBe(true);
  });

  // Jaguar Spots' cards arrive with Q4 (F7's scratch landing): a spots card takes a match by design.
  it("refuses a match answer on every item but a spots card", () => {
    for (const item of CONTENT.filter((c) => kindKey(c) !== "compare_quantity:spots")) {
      expect(answerSpace(item).filter((a) => a.kind === "match" && isCorrectByMath(item, a)), item.id).toEqual([]);
    }
  });

  it("accepts a base-ten answer in any mix of tens and ones", () => {
    const item = CONTENT.find((c) => c.id === "base_ten:34");
    if (!item) throw new Error("base_ten:34 is gone");
    for (const answer of [
      { kind: "compose", tens: 3, ones: 4 },
      { kind: "compose", tens: 2, ones: 14 },
      { kind: "compose", tens: 0, ones: 34 },
    ] as Answer[]) {
      expect(gradeAnswer(item, answer).correct, JSON.stringify(answer)).toBe(true);
      expect(isCorrectByMath(item, answer), JSON.stringify(answer)).toBe(true);
    }
  });
});

describe("the oracle itself", () => {
  it("sweeps every tick of each number line as drawn, the counting-on lines' whole band included", () => {
    for (const item of CONTENT.filter((c): c is Extract<Activity, { type: "number_line_jump" }> => c.type === "number_line_jump")) {
      const ticks = answerSpace(item).filter((a) => a.kind === "position").map((a) => (a.kind === "position" ? a.value : -1));
      expect(Math.max(...ticks), item.id).toBe(lineMax(item)); // the line's last tick, past the target where the line runs on
      expect(ticks[0], item.id).toBe(0);
    }
    const vine = CONTENT.find((c) => kindKey(c) === "number_line_jump:decades" && c.type === "number_line_jump" && c.target < 100);
    expect(vine && answerSpace(vine).some((a) => a.kind === "position" && a.value === 100)).toBe(true); // Vine Climb runs to 100
  });

  it("does the arithmetic of each kind, without the answer key", () => {
    const fact: Activity = { ...base, type: "fact_recall", fact: [7, "-", 3] };
    expect(isCorrectByMath(fact, { kind: "count", value: 4 })).toBe(true);
    expect(isCorrectByMath(fact, { kind: "count", value: 10 })).toBe(false);
    const make: Activity = { ...base, type: "make_ten", addend: 3 };
    expect(isCorrectByMath(make, { kind: "count", value: 7 })).toBe(true);
    const hidden: Activity = { ...base, type: "make_ten", variant: "hidden", whole: 8, addend: 5 };
    expect(isCorrectByMath(hidden, { kind: "count", value: 3 })).toBe(true); // 8 = 5 + ?
    expect(isCorrectByMath(hidden, { kind: "count", value: 5 })).toBe(false);
    const line: Activity = { ...base, type: "number_line_jump", start: 9, target: 4, step: -5 };
    expect(isCorrectByMath(line, { kind: "position", value: 4 })).toBe(true);
    expect(isCorrectByMath(line, { kind: "count", value: 4 })).toBe(false); // the wrong kind of answer is never right
    const compare: Activity = { ...base, type: "compare_quantity", a: 4, b: 4 };
    expect(isCorrectByMath(compare, { kind: "choice", value: "equal" })).toBe(true);
    expect(isCorrectByMath(compare, { kind: "choice", value: "a" })).toBe(false);
  });

  it("puts the answer into the box of a balance, whole side or operand", () => {
    const whole: Activity = { ...base, type: "balance_equation", left: { left: 3, op: "+", right: 4 }, right: 7, missing: "right" };
    expect(isCorrectByMath(whole, { kind: "count", value: 7 })).toBe(true);
    // "3 + 5 = 5 + ?": the box is the right side's right operand.
    const turnaround: Activity = { ...base, type: "balance_equation", variant: "turnaround", left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 }, missing: "right", unknown: "right" };
    expect(isCorrectByMath(turnaround, { kind: "count", value: 3 })).toBe(true);
    expect(isCorrectByMath(turnaround, { kind: "count", value: 8 })).toBe(false); // the whole side's value is not the box
    // "? − 3 = 5": the box is the minuend.
    const minuend: Activity = { ...base, type: "balance_equation", variant: "any_slot", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "left" };
    expect(isCorrectByMath(minuend, { kind: "count", value: 8 })).toBe(true);
    expect(isCorrectByMath(minuend, { kind: "count", value: 2 })).toBe(false);
  });

  it("holds Coconut Spill to a true partition (contract D4)", () => {
    const spill: Activity = { ...base, type: "make_ten", variant: "spill", whole: 5, addend: 2 }; // shown as 2 and 3
    const ok = (parts: number[]) => isCorrectByMath(spill, { kind: "partition", parts });
    expect(ok([1, 4])).toBe(true);
    expect(ok([4, 1])).toBe(true);
    expect(ok([2, 3])).toBe(false); // the way it was shown
    expect(ok([3, 2])).toBe(false); // the same way, turned round
    expect(ok([0, 5])).toBe(false); // each part is at least one
    expect(ok([1, 3])).toBe(false); // does not make the whole
    expect(ok([1, 1, 3])).toBe(false); // two parts only
    expect(isCorrectByMath(spill, { kind: "count", value: 3 })).toBe(false); // a count is not a partition
  });
});

describe("diagnosis closure from below", () => {
  it("tags a wrong answer only with a tag its kind declares", () => {
    const stray: string[] = [];
    for (const item of CONTENT) {
      const declared = producibleTags(item);
      for (const answer of answerSpace(item)) {
        const grade = gradeAnswer(item, answer);
        if (grade.correct) expect(grade.misconceptionTag, item.id).toBeUndefined();
        else if (grade.misconceptionTag !== undefined && !declared.includes(grade.misconceptionTag)) stray.push(`${item.id} ${JSON.stringify(answer)} -> ${grade.misconceptionTag}`);
      }
    }
    expect(stray).toEqual([]);
  });

  /**
   * Tags a kind declares that no wrong answer of its items can produce today, each with the reason. An
   * exact ratchet: a listed tag that starts being produced fails the test (delete its entry), and so does
   * a new declared tag nothing produces.
   */
  // Empty since Wave 1a's integration: the default balance kind stopped declaring the dead
  // equality.operator-on-equals (its expression's sum is always the key), and no other kind declares it.
  const UNPRODUCED: Partial<Record<KindKey, Record<string, string>>> = {};

  it("produces every tag a shipped kind declares from some wrong answer", () => {
    const produced = new Map<KindKey, Set<string>>();
    for (const item of CONTENT) {
      const set = produced.get(kindKey(item)) ?? new Set<string>();
      for (const answer of answerSpace(item)) {
        const tag = gradeAnswer(item, answer).misconceptionTag;
        if (tag !== undefined) set.add(tag);
      }
      produced.set(kindKey(item), set);
    }
    for (const [kind, tags] of produced) {
      const unproduced = Object.keys(UNPRODUCED[kind] ?? {});
      for (const tag of unproduced) expect(tags.has(tag), `${kind} now produces ${tag}: delete its UNPRODUCED entry`).toBe(false);
      expect([...tags, ...unproduced].sort(), kind).toEqual([...PRODUCIBLE_TAGS[kind]].sort());
    }
    for (const kind of Object.keys(UNPRODUCED) as KindKey[]) expect(produced.has(kind), `${kind} has items`).toBe(true);
  });
});
