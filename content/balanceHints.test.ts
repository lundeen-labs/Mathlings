/**
 * The hint ladders of Swap Sides (#42) and Mystery Stone (#44), over every shipped item: four rungs
 * with speech and caption, the number to add said only on the worked rung (which ends "Now you try"),
 * the narrowed rung ringing the pan the board really draws, the worked sentence equal to the pad's
 * finished sentence, and the abstract tier's ladder never naming the box's number early.
 */

import { describe, it, expect } from "vitest"; // test runner functions
import type { Activity, HintStep } from "../core/types"; // the activity and hint-rung types
import { CONTENT } from "./index"; // every shipped item
import { hintsFor } from "./hintLibrary"; // the ladder builder under test
import { balanceAnswer, balanceKnownTerm, balanceOtherSide } from "../core/answerKey"; // the numbers, defined once
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene"; // the board the hint is shown over
import { highlightedSnapIds } from "../game/Stage"; // what the stage rings
import { abstractHint, abstractSentence, filledSentence } from "../manipulatives/abstractSentence"; // the pad's sentence and its ladder

type Seesaw = Extract<Activity, { type: "balance_equation" }>; // a seesaw item
const kinds = CONTENT.filter((a): a is Seesaw => a.type === "balance_equation" && (a.variant === "turnaround" || a.variant === "any_slot")); // the two kinds
const STEPS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"]; // the ladder, lightest first

/** True when `text` says the number `n` as a bare numeral ("3", not "13"). */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // not part of another number
}

/**
 * Whether the answer is a number the board already prints: the stones already on the pan, the known
 * side's total, or (Swap Sides) a number of the known sum, which is the answer by design.
 */
function printed(a: Seesaw): boolean {
  const x = balanceAnswer(a); // the answer
  const known = a.missing === "right" ? a.left : a.right; // the full side
  const sumNumbers = typeof known === "number" ? [known] : [known.left, known.right]; // its numbers
  return x === balanceKnownTerm(a) || x === balanceOtherSide(a) || sumNumbers.includes(x); // on the board already
}

describe("Swap Sides and Mystery Stone hint ladders", () => { // groups the Swap Sides and Mystery Stone ladder checks
  it("covers both kinds", () => { // proves both kinds are among the shipped items
    expect(kinds.some((a) => a.variant === "turnaround")).toBe(true); // Swap Sides items are checked
    expect(kinds.some((a) => a.variant === "any_slot")).toBe(true); // Mystery Stone items are checked
  });

  // proves every rung has speech and caption, only the worked rung has the example
  it("every rung has speech and a caption; only the worked rung has the worked example, ending Now you try", () => {
    for (const a of kinds) { // check each seesaw item
      const h = hintsFor(a); // the ladder
      for (const step of STEPS) { // check each of the four rungs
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

  // proves the number to add is not said before the worked rung
  it("never says the number to add before the worked rung, not even as a word-bounded numeral", () => {
    for (const a of kinds) { // check each seesaw item
      const h = hintsFor(a); // the ladder
      const x = balanceAnswer(a); // the answer
      for (const step of ["nudge", "strategy", "narrowed"] as const) { // the three rungs before the worked one
        const text = `${h[step].speech} ${h[step].caption}`; // every word of the rung
        if (!(a.variant === "any_slot" && printed(a))) expect(says(text, x), `${a.id} ${step}`).toBe(false); // Swap Sides: never; Mystery Stone: unless printed
      }
      expect(says(`${h.worked.speech} ${h.worked.caption}`, x), a.id).toBe(true); // the worked rung shows it
    }
  });

  // proves the rungs say the known total and the number already on the pan
  it("the rungs state the item's numbers: the known side's total and the number already on the pan", () => {
    for (const a of kinds) { // check each seesaw item
      const h = hintsFor(a); // the ladder
      expect(h.nudge.speech, a.id).toContain(`weighs ${balanceOtherSide(a)}`); // the known side
      expect(h.nudge.speech, a.id).toContain(`weighs ${balanceKnownTerm(a)} so far`); // what is already there
      expect(h.strategy.caption, a.id).toContain(`Count on from ${balanceKnownTerm(a)} to ${balanceOtherSide(a)}`); // the count-on
      if (a.variant === "turnaround") expect(h.strategy.speech, a.id).toContain("same two numbers, turned around"); // the property
    }
  });

  it("the worked sentence is the pad's finished sentence", () => { // proves the worked caption equals the pad's finished sentence
    for (const a of kinds) { // check each seesaw item
      const sentence = filledSentence(abstractSentence(a), balanceAnswer(a)); // "3 + 5 = 5 + 3"
      expect(hintsFor(a).worked.caption, a.id).toBe(`${sentence}. Now you try!`); // the same sentence on both
    }
  });

  it("the narrowed highlight rings the pan the board draws", () => { // proves the narrowed rung rings the pan the board draws
    for (const a of kinds) { // check each seesaw item
      const hl = hintsFor(a).narrowed.highlight; // the directive
      expect(hl, a.id).toEqual({ kind: "pulse-snap", snapId: `balance-${a.missing}` }); // the missing side
      const scene = buildBalanceScene(a, "concrete"); // the board it is shown over
      const ringed = highlightedSnapIds(hl, scene.snaps, { [`balance-${a.missing}`]: [PAN_SNAP_ID] }); // with the renderer's alias
      expect(ringed, a.id).toEqual([PAN_SNAP_ID]); // the one missing pan
    }
  });

  // proves the abstract ladder does not name the box's number early
  it("the abstract tier's ladder never names the box's number early unless the sentence prints it", () => {
    for (const a of kinds) { // check each seesaw item
      const x = balanceAnswer(a); // the box's number
      const inSentence = abstractSentence(a).tokens.some((t) => t.kind === "number" && t.value === x); // printed on the pad
      for (const step of ["nudge", "strategy", "narrowed"] as const) { // the three rungs before the worked one
        const h = abstractHint(a, hintsFor(a)[step]); // the rung re-said about the sentence
        if (!inSentence) expect(says(`${h.speech} ${h.caption}`, x), `${a.id} ${step}`).toBe(false); // no leak
      }
    }
  });

  // proves the abstract strategy names the right method for each kind
  it("the abstract strategy names the turn-around for Swap Sides and the count-on for Mystery Stone", () => {
    /** Find a shipped seesaw item by id. Input: the id. Returns the item (fails the test if absent); changes nothing. */
    const find = (id: string) => kinds.find((a) => a.id === id)!; // a shipped item by id
    /** Get the pad's strategy caption for an item. Input: the item. Returns the caption; changes nothing. */
    const strategy = (a: Seesaw) => abstractHint(a, hintsFor(a).strategy).caption; // the pad's strategy rung
    expect(strategy(find("balance_equation:turnaround-3+5"))).toBe( // the Swap Sides 3 + 5 item's abstract strategy caption must equal the text below
      // the expected sentence
      "Both sides add the same two numbers. 3 plus 5 is 8. Start at 5 and count on until you reach 8.",
    ); // 3 + 5 = 5 + ?
    expect(strategy(find("balance_equation:any_slot-?+3=8"))).toBe("Start at 3 and count on until you reach 8."); // ? + 3 = 8
    expect(strategy(find("balance_equation:any_slot-8=?+3"))).toBe("Start at 3 and count on until you reach 8."); // 8 = ? + 3
  });
});
