/**
 * The hint ladders of Number Showdown (#15, two numerals) and Count and Compare (a numeral beside a
 * bunch), over every shipped item: four rungs with speech and caption; which side is more is said
 * only on the worked rung (which ends "Now you try"); the narrowed and worked rungs carry the reveal
 * highlight the board answers by showing the bananas; Count and Compare never says the bunch's count
 * before the worked rung; and the worked rung names the answer key's side.
 */

import { describe, it, expect } from "vitest"; // test runner API
import type { Activity, HintStep } from "../core/types"; // Activity and hint-step types
import { CONTENT } from "./index"; // every shipped item
import { COMPARE_REVEAL_SNAP, hintsFor } from "./hintLibrary"; // the ladder, and the highlight that reveals the bananas
import { compareAnswer } from "../core/answerKey"; // the side with more, defined once

type Compare = Extract<Activity, { type: "compare_quantity" }>; // a compare item
const showdown = CONTENT.filter((a): a is Compare => a.type === "compare_quantity" && a.variant === "numerals"); // Number Showdown
const countCompare = CONTENT.filter((a): a is Compare => a.type === "compare_quantity" && a.variant === "numeral_vs_group"); // Count and Compare
const both = [...showdown, ...countCompare]; // the two kinds
const STEPS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"]; // the ladder, lightest first
const EARLY: HintStep[] = ["nudge", "strategy", "narrowed"]; // the rungs that must not give the answer

/** True when `text` says the number `n` as a bare numeral ("3", not "13"). */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // not part of another number
}

describe("Number Showdown and Count and Compare hint ladders", () => { // hint ladders of the two compare kinds
  it("covers both kinds, with unequal and equal pairs", () => { // both kinds and all answer sides are covered
    expect(showdown.length).toBeGreaterThan(0); // Number Showdown items are checked
    expect(countCompare.length).toBeGreaterThan(0); // Count and Compare items are checked
    expect(both.some((a) => compareAnswer(a) === "equal")).toBe(true); // equal pairs are in the pool
    expect(both.some((a) => compareAnswer(a) === "a")).toBe(true); // first-side-more pairs
    expect(both.some((a) => compareAnswer(a) === "b")).toBe(true); // second-side-more pairs
  });

  it("every rung has speech and a caption; only the worked rung has the worked example, ending Now you try", () => { // every rung has speech and a caption, only worked has an example
    for (const a of both) { // check each item
      const h = hintsFor(a); // the ladder
      for (const step of STEPS) { // check each rung
        expect(h[step].step).toBe(step); // the right rung
        expect(h[step].speech.trim().length, `${a.id} ${step}`).toBeGreaterThan(0); // spoken for pre-readers
        expect(h[step].caption.trim().length, `${a.id} ${step}`).toBeGreaterThan(0); // shown on screen
        if (step !== "worked") expect(h[step].workedExample, `${a.id} ${step}`).toBeUndefined(); // no worked example early
      }
      expect(h.worked.workedExample?.steps.at(-1), a.id).toBe("Now you try."); // hands the turn back
      expect(h.worked.speech, a.id).toMatch(/Now you try\.$/); // the spoken worked example ends the same way
      expect(h.worked.caption, a.id).toMatch(/Now you try!$/); // and the caption
    }
  });

  it("never says which side is more before the worked rung", () => { // early rungs never say which side is more
    for (const a of both) { // check each item
      const h = hintsFor(a); // the ladder
      for (const step of EARLY) { // check each early rung
        const text = `${h[step].speech} ${h[step].caption}`; // everything the rung says
        expect(text, `${a.id} ${step}`).not.toMatch(/more than|the same as|so we tap|\btap\b/i); // no comparison result and no choice to tap
        expect(text, `${a.id} ${step}`).not.toMatch(/\bare the same\.|They are the same/); // no "they are the same" verdict
      }
    }
  });

  it("Count and Compare never says the bunch's count before the worked rung (counting it is the task)", () => { // Count and Compare hides the bunch count early
    for (const a of countCompare.filter((x) => x.a !== x.b)) { // check each unequal-pair item
      const h = hintsFor(a); // the ladder
      for (const step of EARLY) { // check each early rung
        expect(says(`${h[step].speech} ${h[step].caption}`, a.b), `${a.id} ${step}`).toBe(false); // the bunch's count is not told
      }
      expect(says(h.worked.speech, a.b), a.id).toBe(true); // the worked rung counts it out
    }
  });

  it("the narrowed and worked rungs carry the reveal highlight; the lighter rungs carry none", () => { // reveal highlight only on narrowed and worked rungs
    for (const a of both) { // check each item
      const h = hintsFor(a); // the ladder
      expect(h.nudge.highlight, a.id).toBeUndefined(); // the nudge only re-voices the goal
      expect(h.strategy.highlight, a.id).toBeUndefined(); // the strategy only names the method
      expect(h.narrowed.highlight, a.id).toEqual({ kind: "pulse-snap", snapId: COMPARE_REVEAL_SNAP }); // the bananas under the numerals
      expect(h.worked.highlight, a.id).toEqual({ kind: "pulse-snap", snapId: COMPARE_REVEAL_SNAP }); // still shown while worked through
    }
  });

  it("the worked rung names the answer key's side", () => { // the worked rung names the answer key's side
    for (const a of both) { // check each item
      const h = hintsFor(a); // the ladder
      const want = compareAnswer(a); // the right side
      const steps = h.worked.workedExample?.steps ?? []; // the worked steps
      const tapLine = steps[3]; // the step that taps the choice
      if (want === "equal") { // equal amounts
        expect(tapLine, a.id).toBe("Tap Same."); // equal amounts: Same
      } else if (a.variant === "numerals") { // Number Showdown with a bigger numeral
        expect(tapLine, a.id).toBe(`Tap ${Math.max(a.a, a.b)}.`); // the bigger numeral
      } else { // Count and Compare with a bigger side
        expect(tapLine, a.id).toBe(want === "a" ? `Tap the number ${a.a}.` : "Tap the bunch."); // the side with more
      }
      if (want !== "equal") expect(h.worked.speech, a.id).toContain(`${Math.max(a.a, a.b)} is more than ${Math.min(a.a, a.b)}`); // the comparison, in the item's numbers
    }
  });

  it("Bigger Bunch (no variant) keeps the original two-bunch ladder", () => { // Bigger Bunch keeps the original ladder
    const bunch: Compare = { id: "cq", type: "compare_quantity", a: 4, b: 7, skills: ["number_sense.compare"], cpa: "concrete", promptAudio: "a" }; // a Bigger Bunch item
    const h = hintsFor(bunch); // its ladder
    expect(h.nudge.speech).toBe("Look at both bunches. Which one has more?"); // the bunch wording
    expect(h.worked.speech).toContain("bunch B has more"); // and its worked rung
  });
});
