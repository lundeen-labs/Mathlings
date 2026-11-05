import { describe, it, expect } from "vitest";
import { anotherWay, answerKey, boxKey, gradeAnswer, isAnotherWay, JUDGE_KINDS, keyAnswer, numberKey, slotValue } from "./kernel";
import type { Activity, ActivityOf } from "../core/types";
import { checkId, checkKind, CONTENT } from "../content/index";
import { activitySchema } from "../content/schema";
import { WAVE_1B_SAMPLES } from "./wave1bSamples";
import { kindKey } from "../core/kind";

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

  it("grades a make_ten with its own whole: the missing part of that whole", () => {
    const a: Activity = { ...base, id: "13", type: "make_ten", variant: "hidden", whole: 8, addend: 5 };
    expect(gradeAnswer(a, { kind: "count", value: 3 }).correct).toBe(true);
    expect(gradeAnswer(a, { kind: "count", value: 5 }).correct).toBe(false); // 10 - 5 would be wrong here
  });

  it("grades a balance item with an unknown operand against that operand", () => {
    // 3 + 5 = 5 + ? : the box is the right operand of the right side, 3 (not the side's 8)
    const turn: Activity = {
      ...base, id: "14", type: "balance_equation", variant: "turnaround",
      left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 }, missing: "right", unknown: "right",
    };
    expect(gradeAnswer(turn, { kind: "count", value: 3 }).correct).toBe(true);
    expect(gradeAnswer(turn, { kind: "count", value: 8 }).correct).toBe(false);
  });

  it("grades a partition answer wrong for every kind but a spill (the one kind answered in parts)", () => {
    for (const item of CONTENT.filter((a) => kindKey(a) !== "make_ten:spill")) {
      expect(gradeAnswer(item, { kind: "partition", parts: [3, 4] }), item.id).toEqual({ correct: false, misconceptionTag: undefined });
    }
  });
});

describe("the partition branch (Coconut Spill, contract D4)", () => {
  const spill = (whole: number, addend: number): ActivityOf<"make_ten"> => ({
    ...base,
    id: `make_ten:spill-${whole}-${addend}`,
    type: "make_ten",
    variant: "spill",
    whole,
    addend,
  });
  const ok = (a: ActivityOf<"make_ten">, parts: number[]) => gradeAnswer(a, { kind: "partition", parts }).correct;

  it("accepts every other split of the whole, in either order", () => {
    const a = spill(7, 3); // shown 3 and 4
    for (const parts of [[1, 6], [6, 1], [2, 5], [5, 2]]) expect(ok(a, parts), JSON.stringify(parts)).toBe(true);
  });

  it("rejects the shown split, its turnaround, a zero part, a wrong sum and a count", () => {
    const a = spill(7, 3);
    expect(ok(a, [3, 4])).toBe(false); // the way it was shown
    expect(ok(a, [4, 3])).toBe(false); // the same way, turned round
    expect(ok(a, [0, 7])).toBe(false); // each part is at least one
    expect(ok(a, [7, 0])).toBe(false);
    expect(ok(a, [2, 4])).toBe(false); // one short of the whole
    expect(ok(a, [5, 5])).toBe(false); // more than the whole
    expect(ok(a, [1, 2, 4])).toBe(false); // two parts only
    expect(ok(a, [])).toBe(false);
    expect(gradeAnswer(a, { kind: "count", value: 4 }).correct).toBe(false); // a spill is never answered with one number
  });

  it("property: for every whole 4..10 and shown split, exactly the true other partitions grade correct", () => {
    for (let whole = 4; whole <= 10; whole++) {
      for (let addend = 1; addend < whole; addend++) {
        const a = spill(whole, addend);
        for (let p = 0; p <= 12; p++) {
          for (let q = 0; q <= 12; q++) {
            const truth = p >= 1 && q >= 1 && p + q === whole && !(p === addend || p === whole - addend);
            expect(ok(a, [p, q]), `${a.id} [${p}, ${q}]`).toBe(truth);
          }
        }
        // At least one other way exists, so a spill is never a dead end.
        expect(ok(a, anotherWay(a)), a.id).toBe(true);
      }
    }
  });

  it("names the other way nearest the shown split as the worked example (fewest moved, the smaller shell grows on a tie)", () => {
    expect(anotherWay(spill(5, 2))).toEqual([1, 4]); // one moved; 3 + 2 would be the turnaround
    expect(anotherWay(spill(6, 3))).toEqual([4, 2]); // a tie: the left shell grows
    expect(anotherWay(spill(7, 3))).toEqual([2, 5]);
    expect(anotherWay(spill(4, 3))).toEqual([2, 2]);
    expect(answerKey(spill(6, 3))).toBe(4); // the key is the left shell of that way
    expect(() => anotherWay(spill(3, 1))).toThrow(/no second way/); // 1 + 2 is the only split of 3
  });

  it("isAnotherWay is the grader's rule for a spill", () => {
    const a = spill(8, 5);
    for (const parts of [[3, 5], [5, 3], [4, 4], [1, 7], [0, 8], [2, 2]]) {
      expect(isAnotherWay(a, { kind: "partition", parts })).toBe(gradeAnswer(a, { kind: "partition", parts }).correct);
    }
  });
});

describe("answerKey", () => {
  it("is the value a correct answer carries, for every type", () => {
    expect(answerKey({ ...base, id: "t", type: "ten_frame_build", target: 7, frames: 1 })).toBe(7);
    expect(answerKey({ ...base, id: "m", type: "make_ten", addend: 6 })).toBe(4);
    expect(answerKey({ ...base, id: "w", type: "make_ten", whole: 5, addend: 2 })).toBe(3);
    expect(answerKey({ ...base, id: "n", type: "number_line_jump", start: 8, target: 5, step: -3 })).toBe(5);
    expect(answerKey({ ...base, id: "b", type: "base_ten_compose", value: 34 })).toBe(34);
    expect(answerKey({ ...base, id: "f", type: "fact_recall", fact: [12, "-", 9] })).toBe(3);
    expect(answerKey({ ...base, id: "c", type: "compare_quantity", a: 2, b: 9 })).toBe("b");
    expect(answerKey({ ...base, id: "e", type: "compare_quantity", a: 4, b: 4 })).toBe("equal");
    expect(answerKey({ ...base, id: "l", type: "balance_equation", left: 7, right: { left: 3, op: "+", right: 4 }, missing: "left" })).toBe(7);
    expect(answerKey({ ...base, id: "u", type: "balance_equation", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "left" })).toBe(8);
  });

  it("is exactly what the grader accepts on every CONTENT item (keyAnswer)", () => {
    for (const item of CONTENT) {
      expect(gradeAnswer(item, keyAnswer(item)).correct, `${item.id} key ${String(answerKey(item))}`).toBe(true);
    }
  });

  it("keyAnswer builds the shape each type's board commits", () => {
    expect(keyAnswer({ ...base, id: "t", type: "ten_frame_build", target: 7, frames: 1 })).toEqual({ kind: "count", value: 7 });
    expect(keyAnswer({ ...base, id: "s", type: "make_ten", variant: "spill", whole: 7, addend: 3 })).toEqual({ kind: "partition", parts: [2, 5] });
    expect(keyAnswer({ ...base, id: "n", type: "number_line_jump", start: 8, target: 5, step: -3 })).toEqual({ kind: "position", value: 5 });
    expect(keyAnswer({ ...base, id: "b", type: "base_ten_compose", value: 34 })).toEqual({ kind: "compose", tens: 3, ones: 4 });
    expect(keyAnswer({ ...base, id: "c", type: "compare_quantity", a: 2, b: 9 })).toEqual({ kind: "choice", value: "b" });
    expect(keyAnswer({ ...base, id: "f", type: "fact_recall", fact: [12, "-", 9] })).toEqual({ kind: "count", value: 3 });
  });

  it("numberKey is the key of a number kind, and refuses a choice key", () => {
    expect(numberKey({ ...base, id: "m", type: "make_ten", addend: 6 })).toBe(4);
    expect(() => numberKey({ ...base, id: "c", type: "compare_quantity", a: 2, b: 9 })).toThrow(/c: the answer key is the choice "b"/);
  });

  it("boxKey is a balance sentence's box: the missing side, or its unknown operand", () => {
    expect(boxKey({ ...base, id: "l", type: "balance_equation", left: 7, right: { left: 3, op: "+", right: 4 }, missing: "left" })).toBe(7);
    expect(boxKey({ ...base, id: "u", type: "balance_equation", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "left" })).toBe(8);
  });
});

/**
 * Synthetic items of Wave 1b's eight kinds (contract wave-1b.md §3.1 F4): their keys, the right Answer
 * built from each key, and the grader's branches, before any package ships items.
 */
describe("Wave 1b's eight kinds: keys, keyAnswer and grading", () => {
  const separate: Activity = { ...base, id: "ten_frame_build:separate-7-2", type: "ten_frame_build", variant: "separate", prefill: 7, target: 5, frames: 1 };
  const story: Activity = { ...base, id: "ten_frame_build:story-3-5", type: "ten_frame_build", variant: "story", prefill: 3, target: 5, frames: 1 };
  const double: Activity = { ...base, id: "ten_frame_build:double-3-4", type: "ten_frame_build", variant: "double", addends: [3, 4], target: 7, frames: 1 };
  const countOn: ActivityOf<"number_line_jump"> = { ...base, id: "number_line_jump:count_on-2-7", type: "number_line_jump", variant: "count_on", start: 2, step: 7, target: 9 };
  const anotherWay34: Activity = {
    ...base, id: "base_ten_compose:another_way-34", type: "base_ten_compose", variant: "another_way", value: 34, tens: 2, supply: { rods: 3, units: 14 },
  };
  const judge = (left: ActivityOf<"balance_equation">["left"], right: ActivityOf<"balance_equation">["right"]): Activity => ({
    ...base, id: "balance_equation:true_false-x", type: "balance_equation", variant: "true_false", left, right, missing: "right",
  });
  const heavier = (left: number, right: number, ask: "heavier" | "lighter"): Activity => ({
    ...base, id: `balance_equation:heavier-${left}-${right}-${ask}`, type: "balance_equation", variant: "heavier", left, right, missing: "right",
    objects: ["basket", "sack"], ask,
  });
  const spots: Activity = {
    ...base, id: "compare_quantity:spots-5", type: "compare_quantity", variant: "spots", a: 5, b: 6, targetForm: "dice", scatterSeed: 1,
    options: [{ count: 4, form: "row", seed: 1 }, { count: 6, form: "frame", seed: 2 }, { count: 5, form: "fingers", seed: 3 }, { count: 3, form: "dice", seed: 4 }],
  };

  it("separate, story and double are keyed and graded by their target", () => {
    for (const [item, key] of [[separate, 5], [story, 5], [double, 7]] as const) {
      expect(answerKey(item), item.id).toBe(key);
      expect(keyAnswer(item), item.id).toEqual({ kind: "count", value: key });
      expect(gradeAnswer(item, { kind: "count", value: key }).correct, item.id).toBe(true);
      expect(gradeAnswer(item, { kind: "count", value: key + 1 }).correct, item.id).toBe(false);
    }
  });

  it("count_on is keyed by its sum, the key answer starts on the bigger addend, and the grader ignores where counting started", () => {
    expect(answerKey(countOn)).toBe(9);
    expect(keyAnswer(countOn)).toEqual({ kind: "position", value: 9, from: 7 });
    expect(keyAnswer({ ...countOn, start: 7, step: 2 })).toEqual({ kind: "position", value: 9, from: 7 }); // written bigger first
    for (const from of [undefined, 0, 2, 7, 9, 4]) {
      expect(gradeAnswer(countOn, { kind: "position", value: 9, from }).correct, String(from)).toBe(true);
      expect(gradeAnswer(countOn, { kind: "position", value: 8, from }).correct, String(from)).toBe(false);
    }
  });

  it("another_way is keyed by the ones that go with the tens it asks for, and graded on those tens exactly", () => {
    expect(answerKey(anotherWay34)).toBe(14);
    expect(numberKey(anotherWay34)).toBe(14);
    expect(keyAnswer(anotherWay34)).toEqual({ kind: "compose", tens: 2, ones: 14 });
    expect(gradeAnswer(anotherWay34, { kind: "compose", tens: 2, ones: 14 }).correct).toBe(true);
    expect(gradeAnswer(anotherWay34, { kind: "compose", tens: 3, ones: 4 }).correct).toBe(false); // the usual build
    expect(gradeAnswer(anotherWay34, { kind: "compose", tens: 1, ones: 24 }).correct).toBe(false); // the value, but not with 2 tens
    expect(gradeAnswer(anotherWay34, { kind: "compose", tens: 2, ones: 4 }).correct).toBe(false); // the broken ten's ones forgotten
    expect(() => answerKey({ ...anotherWay34, tens: undefined } as Activity)).toThrow(/needs the tens it asks for/);
  });

  it("true_false is keyed by the verdict: it balances, or the side with more goes down", () => {
    expect(answerKey(judge({ left: 3, op: "+", right: 4 }, { left: 5, op: "+", right: 2 }))).toBe("equal");
    expect(answerKey(judge({ left: 3, op: "+", right: 4 }, { left: 7, op: "+", right: 2 }))).toBe("b"); // 7 < 9: the right side goes down
    expect(answerKey(judge(8, { left: 2, op: "+", right: 3 }))).toBe("a");
    expect(keyAnswer(judge(8, 5))).toEqual({ kind: "choice", value: "a" });
  });

  it("heavier is keyed by the heavier side, the lighter one for a lighter ask, or equal for the same mass", () => {
    expect(answerKey(heavier(3, 1, "heavier"))).toBe("a");
    expect(answerKey(heavier(3, 1, "lighter"))).toBe("b");
    expect(answerKey(heavier(1, 4, "heavier"))).toBe("b");
    expect(answerKey(heavier(1, 4, "lighter"))).toBe("a");
    expect(answerKey(heavier(2, 2, "heavier"))).toBe("equal");
    expect(answerKey(heavier(2, 2, "lighter"))).toBe("equal");
    expect(keyAnswer(heavier(1, 4, "lighter"))).toEqual({ kind: "choice", value: "a" });
  });

  it("the judge kinds are graded only by their verdict", () => {
    expect(JUDGE_KINDS).toEqual(["balance_equation:true_false", "balance_equation:heavier"]);
    for (const item of [judge(8, 5), heavier(3, 1, "lighter")]) {
      const key = answerKey(item);
      for (const value of ["a", "b", "equal"] as const) expect(gradeAnswer(item, { kind: "choice", value }).correct, `${item.id} ${value}`).toBe(value === key);
      expect(gradeAnswer(item, { kind: "count", value: boxKey(item as ActivityOf<"balance_equation">) }).correct, item.id).toBe(false);
      expect(() => numberKey(item)).toThrow(/is the choice/);
    }
  });

  it("spots is keyed by the index of the card with as many spots as the target, and graded only as a match", () => {
    expect(answerKey(spots)).toBe(2);
    expect(keyAnswer(spots)).toEqual({ kind: "match", option: 2 });
    for (let option = 0; option < 4; option++) expect(gradeAnswer(spots, { kind: "match", option }).correct, String(option)).toBe(option === 2);
    expect(gradeAnswer(spots, { kind: "choice", value: "a" }).correct).toBe(false);
    expect(gradeAnswer(spots, { kind: "count", value: 5 }).correct).toBe(false);
    expect(() => answerKey({ ...spots, options: [{ count: 4, form: "row", seed: 1 }] } as Activity)).toThrow(/no option card has 5 spots/);
  });

  // Jaguar Spots' cards arrive with Q4 (F7's scratch landing): only their own right card grades right.
  it("a match answer is wrong for every kind but spots", () => {
    for (const item of CONTENT.filter((c) => kindKey(c) !== "compare_quantity:spots")) {
      expect(gradeAnswer(item, { kind: "match", option: 0 }).correct, item.id).toBe(false);
    }
  });

  it("the shared samples (player/wave1bSamples.ts) are shaped as the content rules ask, and their key answers grade right", () => {
    expect(new Set(WAVE_1B_SAMPLES.map((s) => kindKey(s)))).toEqual(
      new Set([
        "ten_frame_build:separate",
        "ten_frame_build:double",
        "ten_frame_build:story",
        "number_line_jump:count_on",
        "base_ten_compose:another_way",
        "balance_equation:true_false",
        "balance_equation:heavier",
        "compare_quantity:spots",
      ]),
    );
    for (const s of WAVE_1B_SAMPLES) {
      expect(() => activitySchema.parse(s), s.id).not.toThrow();
      expect(() => checkKind(s), s.id).not.toThrow();
      expect(() => checkId(s), s.id).not.toThrow();
      expect(gradeAnswer(s, keyAnswer(s)).correct, s.id).toBe(true);
    }
  });

  it("keyAnswer grades correct on all eight kinds", () => {
    for (const item of [separate, story, double, countOn, anotherWay34, judge(8, 5), heavier(2, 2, "lighter"), spots]) {
      expect(gradeAnswer(item, keyAnswer(item)).correct, item.id).toBe(true);
    }
  });
});

describe("slotValue", () => {
  const turn = {
    ...base, id: "s", type: "balance_equation" as const,
    left: { left: 3, op: "+" as const, right: 5 }, right: { left: 5, op: "+" as const, right: 3 }, missing: "right" as const,
  };

  it("is a whole side's value, or one operand of that side", () => {
    expect(slotValue(turn, "left")).toBe(8);
    expect(slotValue(turn, "right")).toBe(8);
    expect(slotValue(turn, "right", "left")).toBe(5);
    expect(slotValue(turn, "right", "right")).toBe(3);
    expect(slotValue({ ...turn, left: { left: 9, op: "-", right: 1 } }, "left")).toBe(8);
  });

  it("refuses an operand of a side that is a plain number", () => {
    expect(() => slotValue({ ...turn, right: 8 }, "right", "left")).toThrow(/no operand/);
  });
});
