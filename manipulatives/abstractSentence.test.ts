import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { gradeAnswer } from "../player/kernel";
import { CONTENT } from "../content";
import { kindKey, tiersFor } from "../core/kind";
import { selectHint } from "../player/hints";
import {
  abstractHint,
  abstractSentence,
  answeredOnPad,
  answerFromEntry,
  correctEntry,
  filledSentence,
  isSpatialActivity,
  sentenceHint,
  spokenSentence,
  type AbstractSentence,
  type SentenceToken,
} from "./abstractSentence";
import { UNKNOWN, num, op } from "./sentences/shared";
import { base } from "./sentences/testHelpers";
import { ANOTHER_WAY, COUNT_ON, DOUBLE, HEAVIER, SEPARATE, SPOTS, STORY, TRUE_FALSE } from "../player/wave1bSamples";

const tf = (target: number): Activity => ({
  ...base,
  id: `tf${target}`,
  type: "ten_frame_build",
  target,
  frames: target > 10 ? 2 : 1,
});

// Each family's own sentence shape is tested beside its builder: sentences/<family>.test.ts.

describe("abstractSentence", () => {
  it("every sentence has exactly one unknown and allows two digits", () => {
    const items: Activity[] = [
      tf(7),
      { ...base, id: "mt", type: "make_ten", addend: 2 },
      { ...base, id: "nl", type: "number_line_jump", start: 0, target: 9, step: 9 },
      { ...base, id: "bt", type: "base_ten_compose", value: 99 },
      { ...base, id: "b", type: "balance_equation", left: 4, right: { left: 1, op: "+", right: 3 }, missing: "left" },
    ];
    for (const a of items) {
      const s = abstractSentence(a);
      expect(s.tokens.filter((t) => t.kind === "unknown")).toHaveLength(1);
      expect(s.maxDigits).toBe(2);
    }
  });

  it("refuses the non-spatial activities (fact recall has its own pad, compare is a choice)", () => {
    const fr: Activity = { ...base, id: "fr", type: "fact_recall", fact: [2, "+", 3] };
    const cq: Activity = { ...base, id: "cq", type: "compare_quantity", a: 2, b: 3 };
    expect(isSpatialActivity(fr)).toBe(false);
    expect(isSpatialActivity(cq)).toBe(false);
    expect(() => abstractSentence(fr)).toThrow();
    expect(() => answerFromEntry(cq, 1)).toThrow();
  });

  it("answeredOnPad: every spatial item's sentence tier is the pad, but a judge card's is its verdict buttons", () => {
    expect(answeredOnPad(TRUE_FALSE)).toBe(false); // Fair Seesaw?: the sentence on the beam and three buttons
    expect(isSpatialActivity(TRUE_FALSE)).toBe(true); // still a spatial board
    expect(answeredOnPad(HEAVIER)).toBe(true); // no abstract tier at all (KIND_TIERS), so the pad never comes up
    for (const item of [SEPARATE, STORY, DOUBLE, COUNT_ON, ANOTHER_WAY]) expect(answeredOnPad(item), item.id).toBe(true);
    expect(answeredOnPad(SPOTS)).toBe(false); // a card choice, never a pad of this kind
    expect(answeredOnPad({ ...base, id: "fr", type: "fact_recall", fact: [2, "+", 3] })).toBe(false); // its own pad, not a sentence of a board
    // every other shipped item as before (Fair Seesaw?'s, once Q2 ships them, are the one exception)
    for (const item of CONTENT.filter((c) => kindKey(c) !== "balance_equation:true_false")) expect(answeredOnPad(item), item.id).toBe(isSpatialActivity(item));
  });
});

describe("answerFromEntry — the exact Answer shape each activity's grader expects", () => {
  it("count for ten frame, make ten and balance; position for the number line; compose for base ten", () => {
    expect(answerFromEntry(tf(7), 7)).toEqual({ kind: "count", value: 7 });
    expect(answerFromEntry({ ...base, id: "m", type: "make_ten", addend: 6 }, 4)).toEqual({ kind: "count", value: 4 });
    expect(
      answerFromEntry({ ...base, id: "n", type: "number_line_jump", start: 3, target: 7 }, 7),
    ).toEqual({ kind: "position", value: 7 });
    expect(answerFromEntry({ ...base, id: "b", type: "base_ten_compose", value: 34 }, 34)).toEqual({
      kind: "compose",
      tens: 3,
      ones: 4,
    });
    expect(
      answerFromEntry({ ...base, id: "q", type: "balance_equation", left: 2, right: 2, missing: "right" }, 2),
    ).toEqual({ kind: "count", value: 2 });
  });

  it("a reversed two-digit entry still reaches the place-value diagnosis", () => {
    const a: Activity = { ...base, id: "b", type: "base_ten_compose", value: 34 };
    const grade = gradeAnswer(a, answerFromEntry(a, 43));
    expect(grade.correct).toBe(false);
    expect(grade.misconceptionTag).toBe("baseten.tens-ones-swapped");
  });
});

describe("correctEntry + filledSentence", () => {
  it("the answer key as a number, and the sentence with the box filled (minus as −)", () => {
    const mt: Activity = { ...base, id: "m", type: "make_ten", addend: 6 };
    const back: Activity = { ...base, id: "b", type: "number_line_jump", start: 8, target: 5 };
    const left: Activity = {
      ...base,
      id: "l",
      type: "balance_equation",
      left: { left: 2, op: "+", right: 3 },
      right: 5,
      missing: "left",
    };
    expect(correctEntry(mt)).toBe(4);
    expect(correctEntry(left)).toBe(5);
    expect(filledSentence(abstractSentence(mt), correctEntry(mt))).toBe("6 + 4 = 10");
    expect(filledSentence(abstractSentence(back), correctEntry(back))).toBe("8 − 3 = 5");
    expect(filledSentence(abstractSentence(left), correctEntry(left))).toBe("5 = 5");
    // the key always grades correct through the pad's Answer
    for (const a of [mt, back, left, tf(13)]) {
      expect(gradeAnswer(a, answerFromEntry(a, correctEntry(a))).correct).toBe(true);
    }
  });
});

describe("spokenSentence", () => {
  it("reads the sentence in words, the unknown as 'what number', or as the typed entry", () => {
    const s = abstractSentence({ ...base, id: "m", type: "make_ten", addend: 6 });
    expect(spokenSentence(s)).toBe("6 plus what number equals 10?");
    expect(spokenSentence(s, "4")).toBe("6 plus 4 equals 10");
    const back = abstractSentence({ ...base, id: "b", type: "number_line_jump", start: 8, target: 5 });
    expect(spokenSentence(back)).toBe("8 minus 3 equals what number?");
  });
});

/** Evaluate one side of a sentence (numbers joined by + and -), the box read as `box`. */
function side(tokens: SentenceToken[], box: number): number {
  let total = 0;
  let sign = 1;
  for (const t of tokens) {
    if (t.kind === "operator") sign = t.symbol === "-" ? -1 : 1;
    else total += sign * (t.kind === "number" ? t.value : box);
  }
  return total;
}

/**
 * The CONTENT items that can be played on the pad (`answeredOnPad`). A kind that stops at pictorial (a
 * scatter count, a spill) never reaches the abstract tier (`tiersFor`, clamped by the player), so it has
 * no sentence to check, and a judge card's sentence tier is its verdict buttons, not the pad.
 */
const onPad = CONTENT.filter(answeredOnPad).filter((a) => tiersFor(a).includes("abstract"));

describe("every shipped spatial item (CONTENT), at the abstract tier", () => {
  const spatial = onPad;

  it("covers all five spatial types", () => {
    expect(new Set(spatial.map((a) => a.type)).size).toBe(5);
  });

  it("the sentence is true with the key in the box, and false with any other two-digit entry", () => {
    for (const a of spatial) {
      const { tokens } = abstractSentence(a);
      const eq = tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
      const lhs = tokens.slice(0, eq);
      const rhs = tokens.slice(eq + 1);
      const key = correctEntry(a);
      expect(side(lhs, key), a.id).toBe(side(rhs, key));
      for (let v = 0; v <= 99; v++) {
        if (v !== key) expect(side(lhs, v) === side(rhs, v), `${a.id} entry ${v}`).toBe(false);
      }
    }
  });

  it("only the key grades correct through the pad's Answer, and the key fits the pad", () => {
    for (const a of spatial) {
      const key = correctEntry(a);
      expect(String(key).length, a.id).toBeLessThanOrEqual(abstractSentence(a).maxDigits);
      for (let v = 0; v <= 99; v++) {
        expect(gradeAnswer(a, answerFromEntry(a, v)).correct, `${a.id} entry ${v}`).toBe(v === key);
      }
    }
  });
});

describe("abstractHint — the hint ladder re-said about the sentence on the pad", () => {
  const steps = ["nudge", "strategy", "narrowed", "worked"] as const;
  /**
   * Matches `n` said as a whole number. `String.raw` keeps `\b` a word boundary: in a plain template
   * literal it is a backspace (0x08), and the pattern then never matches anything.
   */
  const saysNumber = (n: number) => new RegExp(String.raw`\b${n}\b`);

  it("keeps each rung's step, icon and highlight; only the worked rung says the answer", () => {
    let unprinted = 0; // rungs whose answer is not already printed in the sentence, so it must not be said
    for (const a of onPad) {
      const key = correctEntry(a);
      for (const step of steps) {
        const generated = selectHint(a, step);
        const h = abstractHint(a, generated);
        expect(h.step).toBe(step);
        expect(h.icon).toBe(generated.icon);
        expect(h.highlight).toEqual(generated.highlight);
        expect(h.speech.length, `${a.id} ${step}`).toBeGreaterThan(0);
        expect(h.caption.length, `${a.id} ${step}`).toBeGreaterThan(0);
        // No board words: the pad shows a sentence, not cells, hops, rods or a scale.
        expect(`${h.speech} ${h.caption}`).not.toMatch(/cell|frame|hop|rod|block|scale|stone|berr|dot/i);
        if (step === "worked") {
          expect(h.workedExample?.steps.at(-1)).toBe("Now you try.");
          expect(h.caption).toBe(`${filledSentence(abstractSentence(a), key)}. Now you try!`);
        } else {
          expect(h.workedExample).toBeUndefined();
          // The box's number is never said before the worked rung (unless it is already
          // printed in the sentence, as in "? = 7").
          const printed = abstractSentence(a).tokens.some((t) => t.kind === "number" && t.value === key);
          if (!printed) {
            unprinted += 1;
            expect(`${h.speech} ${h.caption}`, `${a.id} ${step}`).not.toMatch(saysNumber(key));
          }
        }
      }
    }
    expect(unprinted).toBeGreaterThan(0); // the no-leak check ran on real hints, not on none
  });

  it("the whole-number check really fires (a planted leak is caught, a longer number is not)", () => {
    expect("Start at 3 and count on 7.").toMatch(saysNumber(7));
    expect("7 is the answer").toMatch(saysNumber(7));
    expect("Count to 17.").not.toMatch(saysNumber(7));
  });

  it("names a counting strategy that fits the sentence", () => {
    const strategy = (a: Activity) => abstractHint(a, selectHint(a, "strategy")).caption;
    expect(strategy({ ...base, id: "m", type: "make_ten", addend: 6 })).toBe(
      "Start at 6 and count on until you reach 10.",
    );
    expect(strategy({ ...base, id: "b", type: "number_line_jump", start: 8, target: 5 })).toBe(
      "Start at 8 and count back 3.",
    );
    expect(strategy({ ...base, id: "t", type: "base_ten_compose", value: 34 })).toBe("Start at 30 and count on 4.");
    expect(
      strategy({ ...base, id: "l", type: "balance_equation", left: { left: 2, op: "+", right: 3 }, right: 5, missing: "left" }),
    ).toBe("The equals sign means both sides are the same amount.");
    expect(
      strategy({ ...base, id: "r", type: "balance_equation", left: 4, right: { left: 1, op: "+", right: 3 }, missing: "left" }),
    ).toBe("Start at 1 and count on 3.");
    expect(abstractHint(tf(7), selectHint(tf(7), "nudge")).caption).toBe(
      "Read it again: 5 + 2 = ? What number goes in the box?",
    );
  });

  // A sentence's own rungs, from a real item's generated ladder (step, icon and highlight).
  const ladderItem: Activity = { ...base, id: "nl", type: "number_line_jump", start: 0, target: 40, step: 40 };
  const rungs = (sentence: AbstractSentence, key: number) =>
    steps.map((step) => sentenceHint(sentence, key, selectHint(ladderItem, step)));

  it("says a family builder's own strategy on the strategy, narrowed and worked rungs", () => {
    const own = "Count on by tens: 10, 20, 30, and on.";
    const sentence: AbstractSentence = { tokens: [num(0), op("+"), num(40), op("="), UNKNOWN], maxDigits: 2, strategy: own };
    const [nudge, strategy, narrowed, worked] = rungs(sentence, 40);
    expect(nudge.caption).toBe("Read it again: 0 + 40 = ? What number goes in the box?");
    expect(nudge.speech).not.toContain(own);
    expect(strategy.speech).toBe(own);
    expect(strategy.caption).toBe(own);
    expect(narrowed.speech).toBe(`The glowing box is the number to find. ${own}`);
    expect(narrowed.caption).toBe(`The glowing box is the number to find. ${own}`);
    expect(worked.speech).toBe(`Watch: ${own} The box is 40. Now you try.`);
    expect(worked.workedExample?.steps).toEqual(["Read it: 0 + 40 = ?", own, "So the box is 40: 0 + 40 = 40.", "Now you try."]);
    // Without one, the same sentence falls back to the generic rule.
    const generic = rungs({ ...sentence, strategy: undefined }, 40)[1];
    expect(generic.caption).toBe("Start at 0 and count on 40.");
  });

  /**
   * The number a counting strategy leads to: "Start at 3 and count on 5." counts to 8, and "Start at 8
   * and count back until you reach 5." takes 3 counts (a count on towards a smaller number comes out
   * negative). `undefined` when the strategy names no count.
   */
  function countedTo(strategy: string): number | undefined {
    const by = /^Start at (\d+) and count (on|back) (\d+)\.$/.exec(strategy);
    if (by !== null) return by[2] === "on" ? Number(by[1]) + Number(by[3]) : Number(by[1]) - Number(by[3]);
    const until = /^Start at (\d+) and count (on|back) until you reach (\d+)\.$/.exec(strategy);
    if (until !== null) return until[2] === "on" ? Number(until[3]) - Number(until[1]) : Number(until[1]) - Number(until[3]);
    return undefined;
  }

  it("a strategy that names a count always counts to the number in the box (every pad item)", () => {
    let counted = 0;
    for (const a of onPad) {
      const strategy = abstractHint(a, selectHint(a, "strategy")).caption;
      const n = countedTo(strategy);
      if (n === undefined) continue;
      counted += 1;
      expect(n, `${a.id}: ${strategy}`).toBe(correctEntry(a));
    }
    expect(counted).toBeGreaterThan(0);
  });

  it("never counts the known side, or counts on towards a smaller number, when the box is an operand", () => {
    const same = "The equals sign means both sides are the same amount.";
    const cases: { sentence: SentenceToken[]; key: number; strategy: string }[] = [
      // Swap Sides: counting 3 + 5 lands on 8, the operator-on-equals answer
      { sentence: [num(3), op("+"), num(5), op("="), num(5), op("+"), UNKNOWN], key: 3, strategy: same },
      { sentence: [num(5), op("+"), UNKNOWN, op("="), num(3), op("+"), num(5)], key: 3, strategy: same },
      // Mystery Stone: take-away counts back, and an unknown minuend is not a count from the known side
      { sentence: [num(8), op("-"), UNKNOWN, op("="), num(5)], key: 3, strategy: "Start at 8 and count back until you reach 5." },
      { sentence: [num(5), op("="), num(8), op("-"), UNKNOWN], key: 3, strategy: "Start at 8 and count back until you reach 5." },
      { sentence: [UNKNOWN, op("-"), num(3), op("="), num(5)], key: 8, strategy: same },
      { sentence: [UNKNOWN, op("+"), num(2), op("="), num(6)], key: 4, strategy: same },
      // Under the Leaf: the part hiding is the count from the shown part up to the whole
      { sentence: [num(8), op("="), num(5), op("+"), UNKNOWN], key: 3, strategy: "Start at 5 and count on until you reach 8." },
    ];
    for (const { sentence, key, strategy } of cases) {
      const [, strategyRung, narrowed, worked] = rungs({ tokens: sentence, maxDigits: 2 }, key);
      expect(strategyRung.caption).toBe(strategy);
      expect(narrowed.caption).toBe(`The glowing box is the number to find. ${strategy}`);
      expect(worked.speech).toBe(`Watch: ${strategy} The box is ${key}. Now you try.`);
      const n = countedTo(strategy);
      if (n !== undefined) expect(n, strategy).toBe(key);
      expect(`${strategyRung.speech} ${narrowed.speech} ${worked.speech}`).not.toMatch(/count on 5|count on until you reach 5/);
    }
  });

  it("abstractHint is sentenceHint over the item's own sentence and key", () => {
    for (const a of onPad) {
      for (const step of steps) {
        const generated = selectHint(a, step);
        expect(abstractHint(a, generated)).toEqual(sentenceHint(abstractSentence(a), correctEntry(a), generated));
      }
    }
  });
});
