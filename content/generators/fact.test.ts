import { describe, it, expect } from "vitest";
import { factRecallItems, factVariants, FACT_KIND_META } from "./fact";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import { CONTENT, checkId, checkKind } from "../index";
import { ITEM_FLOOR } from "../kinds";
import { hintsFor } from "../hintLibrary";
import { tiersFor } from "../../core/kind";
import type { Activity, ActivityOf } from "../../core/types";
import { PRODUCIBLE_FACT } from "../../player/diagnosers/fact";
import { answerKey, gradeAnswer } from "../../player/kernel";
import { praiseFor, storyFor } from "../../game/story";
import { effectiveLevel } from "../../player/cpa";
import { guideFor, regionOf } from "../../game/guides";
import { BANNED_CHILD_WORDS } from "../../story/terms";

describe("generators", () => {
  it("factRecallItems are all additions and subtractions within 20 and valid", () => {
    const items = factRecallItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "fact_recall") {
        const [a, op, b] = item.fact;
        if (op === "+") {
          expect(a + b).toBeLessThanOrEqual(20);
        } else {
          expect(a - b).toBeGreaterThanOrEqual(0);
          expect(a).toBeLessThanOrEqual(20);
        }
      }
    }
  });
});

const fives = factVariants() as ActivityOf<"fact_recall">[];
const factText = (a: ActivityOf<"fact_recall">) => `${a.fact[0]}${a.fact[1]}${a.fact[2]}`;

describe("Five-Finger Facts (#28)", () => {
  it("ships every sum and difference within 5 but 0 + 0 and 0 − 0, valid, with the kind's tags", () => {
    expect(FACT_KIND_META["fact_recall:within_5"].pending).toBeUndefined();
    expect(fives.length).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(fives).toHaveLength(40);
    assertAllValid(fives);
    assertUniqueIds(fives);
    assertMisconceptionTags(fives);
    for (const a of fives) {
      expect(() => checkKind(a)).not.toThrow();
      expect(() => checkId(a)).not.toThrow();
      expect(a.id).toBe(`fact_recall:within_5-${factText(a)}`);
      const [x, , y] = a.fact;
      for (const n of [x, y, answerKey(a)]) {
        expect(n, a.id).toBeGreaterThanOrEqual(0);
        expect(n, a.id).toBeLessThanOrEqual(5);
      }
      expect(x + y, a.id).toBeGreaterThan(0);
    }
    expect(CONTENT.filter((a) => a.type === "fact_recall" && a.variant === "within_5").map((a) => a.id)).toEqual(fives.map((a) => a.id));
  });

  it("carries the same fact as the identical Quick Facts item, so the two share one review schedule", () => {
    const quick = new Map(factRecallItems().map((a) => [a.id, a]));
    for (const a of fives) {
      const twin = quick.get(`fact:${factText(a)}`) as ActivityOf<"fact_recall"> | undefined;
      expect(twin, a.id).toBeDefined();
      expect(twin?.fact, a.id).toEqual(a.fact);
    }
  });

  it("homes every fact on fluency.within_5 at Hammock Hollow with Zen", () => {
    for (const a of fives) {
      expect(a.skills).toEqual(["fluency.within_5"]);
      expect(regionOf(a), a.id).toBe("hammock_hollow");
      expect(guideFor(a), a.id).toBe("zen");
    }
  });

  it("orders easiest first: zeros, nothing left, sums of fingers by size, then take-aways", () => {
    const zero = (a: ActivityOf<"fact_recall">) => (a.fact[1] === "+" ? Math.min(a.fact[0], a.fact[2]) === 0 : a.fact[2] === 0);
    const nothingLeft = (a: ActivityOf<"fact_recall">) => a.fact[1] === "-" && a.fact[2] === a.fact[0];
    const zeros = fives.filter(zero).length;
    const empties = fives.filter(nothingLeft).length;
    expect(fives.slice(0, 3).map(factText)).toEqual(["0+1", "1+0", "1-0"]);
    expect(fives.slice(0, zeros).every(zero)).toBe(true);
    expect(fives.slice(zeros, zeros + empties).every(nothingLeft)).toBe(true);
    const firstTake = fives.findIndex((a, i) => i >= zeros + empties && a.fact[1] === "-");
    const sums = fives.slice(zeros + empties, firstTake);
    expect(sums.every((a) => a.fact[1] === "+" && a.fact[0] > 0 && a.fact[2] > 0)).toBe(true);
    expect(sums.map((a) => a.fact[0] + a.fact[2])).toEqual(sums.map((a) => a.fact[0] + a.fact[2]).sort((x, y) => x - y));
    expect(fives.slice(firstTake).every((a) => a.fact[1] === "-" && a.fact[2] > 0 && a.fact[2] < a.fact[0])).toBe(true);
    // the hardest third, which decides mastery (mastery/evidence.ts), is real facts: no zero, nothing left
    const hard = fives.slice(Math.floor(((fives.length - 1) * 2) / 3));
    expect(hard.filter((a) => zero(a) || nothingLeft(a)).map(factText)).toEqual([]);
  });

  it("can show every fact bare: authored as dots, one tier from the equation and one from the hands", () => {
    for (const a of fives) {
      expect(a.cpa, a.id).toBe("pictorial");
      expect(effectiveLevel({ authored: a.cpa, skillMastery: 0.9, missCount: 0, forcedConcrete: false }), a.id).toBe("abstract");
      expect(effectiveLevel({ authored: a.cpa, skillMastery: 0.9, missCount: 4, forcedConcrete: false }), a.id).toBe("concrete");
    }
  });
});

describe("Five-Finger Facts' grading and diagnosis", () => {
  const fact = (t: string) => fives.find((a) => factText(a) === t) as Activity;

  it("accepts only the result, and names each slip", () => {
    expect(gradeAnswer(fact("2+3"), { kind: "count", value: 5 }).correct).toBe(true);
    expect(gradeAnswer(fact("2+3"), { kind: "count", value: 4 }).misconceptionTag).toBe("fact.count-on-error");
    expect(gradeAnswer(fact("2+3"), { kind: "count", value: 3 }).misconceptionTag).toBe("fact.returned-addend");
    expect(gradeAnswer(fact("4-1"), { kind: "count", value: 5 }).misconceptionTag).toBe("fact.added-not-subtracted");
    expect(gradeAnswer(fact("4-1"), { kind: "count", value: 2 }).misconceptionTag).toBe("fact.off-by-one");
    expect(gradeAnswer(fact("4-1"), { kind: "count", value: 3 }).correct).toBe(true);
  });

  it("reaches every tag the kind declares", () => {
    const seen = new Set<string>();
    for (const a of fives) {
      for (let value = 0; value <= 10; value++) {
        const tag = gradeAnswer(a, { kind: "count", value }).misconceptionTag;
        if (tag) seen.add(tag);
      }
    }
    expect([...seen].sort()).toEqual([...PRODUCIBLE_FACT["fact_recall:within_5"]].sort());
  });
});

describe("Five-Finger Facts' words", () => {
  const fact = (t: string) => fives.find((a) => factText(a) === t) as Activity;

  it("asks in Zen's slow voice by tier, and praises the fingers with the real numbers", () => {
    expect(storyFor(fact("2+3")).ask).toBe("Let's go slowly. What is 2 plus 3? Look at the fingers.");
    expect(storyFor(fact("2+3"), "pictorial").ask).toBe("Let's go slowly. What is 2 plus 3? Look at the dots.");
    expect(storyFor(fact("4-1"), "abstract").ask).toBe("Let's go slowly. What is 4 minus 1?");
    expect(praiseFor(fact("2+3"), true)).toBe("You took your time! 2 and 3 more make 5 fingers up. 2 + 3 = 5!");
    expect(praiseFor(fact("4-3"), false)).toBe("You kept trying! 1 finger is still up. 4 - 3 = 1!");
    expect(praiseFor(fact("4-1"), true, "abstract")).toBe("You took your time! 4 - 1 = 3!");
    // Quick Facts are unchanged: Rhythm, one presentation
    const quick = factRecallItems()[0];
    expect(storyFor(quick, "abstract")).toEqual(storyFor(quick));
  });

  it("hints on the child's own fingers, and says the result only on the worked rung", () => {
    for (const a of fives) {
      const h = hintsFor(a);
      const result = answerKey(a) as number;
      const [x, , y] = (a as ActivityOf<"fact_recall">).fact;
      for (const step of ["nudge", "strategy", "narrowed"] as const) {
        const said = `${h[step].speech} ${h[step].caption}`;
        // the result is never said, unless it is a number of the fact itself (3 - 0 = 3)
        if (result !== x && result !== y) expect(said, `${a.id} ${step}`).not.toMatch(new RegExp(String.raw`\b${result}\b`));
      }
      expect(h.worked.workedExample?.steps.at(-1)).toBe("Now you try.");
    }
    expect(hintsFor(fact("2+3")).strategy.speech).toBe("Hold up 2 fingers. Then hold up 3 more. Count them all.");
    expect(hintsFor(fact("2+3")).narrowed.speech).toBe("Start at 3. Count on 2 more fingers.");
    expect(hintsFor(fact("4-1")).strategy.speech).toBe("Hold up 4 fingers. Fold down 1. Count the fingers still up.");
    expect(hintsFor(fact("3+0")).narrowed.speech).toBe("Adding zero puts up no more fingers, so nothing changes.");
    expect(hintsFor(fact("4-1")).worked.speech).toBe("Watch: I hold up 4 fingers and fold 1 down. 3 fingers are still up. So 4 minus 1 is 3. Now you try.");
  });

  it("says a zero as none: never 'fold down 0', 'hold up 0' or '0 fingers'", () => {
    expect(hintsFor(fact("5-0")).strategy.speech).toBe("Hold up 5 fingers. Fold none down. Count them.");
    expect(hintsFor(fact("0+3")).strategy.speech).toBe("Hold up 3 fingers. The other hand has none.");
    for (const a of fives) {
      for (const h of Object.values(hintsFor(a))) {
        for (const text of [h.speech, h.caption, ...(h.workedExample?.steps ?? [])]) expect(text, a.id).not.toMatch(/fold (down )?0\b|hold up 0\b|\b0 fingers?\b/i);
      }
    }
  });

  it("keeps the strategy and narrowed rungs a pre-reader hears to 10 words a sentence", () => {
    for (const a of fives) {
      const h = hintsFor(a);
      for (const step of ["strategy", "narrowed"] as const) {
        for (const sentence of h[step].speech.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, `${a.id} ${step}: ${sentence}`).toBeLessThanOrEqual(10);
      }
    }
  });

  it("keeps every sentence at 14 words or fewer and free of banned words", () => {
    for (const a of fives) {
      const lines: string[] = [];
      for (const level of tiersFor(a)) lines.push(storyFor(a, level).ask, praiseFor(a, true, level), praiseFor(a, false, level));
      for (const h of Object.values(hintsFor(a))) lines.push(h.speech, h.caption, ...(h.workedExample?.steps ?? []));
      for (const text of lines) {
        for (const sentence of text.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, `${a.id}: ${sentence}`).toBeLessThanOrEqual(14);
        for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), a.id).not.toMatch(new RegExp(String.raw`\b${w}\b`));
      }
    }
  });
});
