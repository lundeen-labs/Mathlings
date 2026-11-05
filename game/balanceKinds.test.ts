/**
 * The copy of Swap Sides (#42) and Mystery Stone (#44), over every shipped item: Pixel the Chameleon
 * hosts both at Seesaw River; the ask at the concrete and pictorial tiers states the item's own numbers
 * (the known side, the stones already on the other pan, the side to add to) and Mystery Stone's never
 * says the mystery number; the process praise names how many the child added and the finished
 * sentence; the abstract sentence has the box in the term's place; and the writing rules hold.
 */

import { describe, it, expect } from "vitest"; // vitest suite, test and assertion functions
import type { Activity } from "../core/types"; // the activity type
import { CONTENT } from "../content"; // every shipped activity
import { balanceAnswer, balanceKnownTerm, balanceOtherSide } from "../core/answerKey"; // the numbers, defined once
import { FIRST_TRY_CHEER, praiseFor, skinFor, storyFor } from "./story"; // story copy helpers
import { guideFor, regionOf } from "./guides"; // guide and region lookups
import { abstractSentence, answerFromEntry, correctEntry, filledSentence, sentenceText } from "../manipulatives/abstractSentence"; // the pad
import { gradeAnswer } from "../player/kernel"; // the grader

type Seesaw = Extract<Activity, { type: "balance_equation" }>; // a seesaw item
const swap = CONTENT.filter((a): a is Seesaw => a.type === "balance_equation" && a.variant === "turnaround"); // Swap Sides
const mystery = CONTENT.filter((a): a is Seesaw => a.type === "balance_equation" && a.variant === "any_slot"); // Mystery Stone
const both = [...swap, ...mystery]; // the two kinds

/** True when `text` says the number `n` as a bare numeral. */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // not part of another number
}

/** Words the writing rules ban: hurry and timer words, and praise of the child instead of the work. */
const BANNED = /\b(hurry|quick|quickly|fast|timer|seconds|smart|clever|genius)\b/i;

describe("who hosts the two kinds", () => { // suite: the guide, region and skins of both kinds
  it("both are Pixel's, at Seesaw River, with river stones (dots when drawn)", () => { // test: both kinds are Pixel's at Seesaw River
    for (const a of both) { // each Swap Sides and Mystery Stone item
      expect(regionOf(a), a.id).toBe("balance_bay"); // Seesaw River
      expect(guideFor(a), a.id).toBe("pixel"); // Pixel the Chameleon
      expect(skinFor(a, "weight"), a.id).toBe("stone"); // river stones on the log seesaw
      expect(skinFor(a, "weight", "pictorial"), a.id).toBe("dot"); // dots in the ink drawing
    }
  });
});

describe("the ask states the item's numbers", () => { // suite: the ask states the item's own numbers
  for (const tier of ["concrete", "pictorial"] as const) { // once per scene tier
    it(`@ ${tier}`, () => { // test for this tier
      const piece = tier === "pictorial" ? "dot" : "stone"; // what the board shows
      for (const a of both) { // each item of both kinds
        const ask = storyFor(a, tier).ask; // the guide's ask
        const shown = a.missing === "right" ? "left" : "right"; // the known side
        const k = balanceKnownTerm(a); // already on the other pan
        expect(ask, a.id).toContain(`The ${a.missing} side has ${k} ${piece}`); // the stones already there
        expect(ask, a.id).toContain(`Add ${piece}s to the ${a.missing} side`); // where to add
        expect(ask, a.id).not.toMatch(BANNED); // no hurry, no ability words
        if (a.variant === "turnaround") { // Swap Sides: the known side is a sum
          const known = a[shown] as { left: number; right: number }; // the known sum
          expect(ask, a.id).toContain(`The ${shown} side is ${known.left} plus ${known.right}.`); // both numbers of the known sum
        } else { // Mystery Stone: the known side is a total
          expect(ask, a.id).toContain(`The ${shown} side has ${balanceOtherSide(a)} ${piece}`); // the known side's total
          expect(ask, a.id).toContain("a mystery number"); // the unknown, unnamed
          const x = balanceAnswer(a); // the mystery number
          if (x !== k && x !== balanceOtherSide(a)) expect(says(ask, x), a.id).toBe(false); // never said in the ask
        }
        expect(storyFor(a, tier).prop, a.id).toBe(piece); // the prop beside the ask matches the board
      }
    });
  }
});

describe("the praise names what the child did", () => { // suite: the praise names what the child did
  it("first try and after misses, at both scene tiers: how many were added and the finished sentence", () => { // test: praise on first try and after misses
    for (const a of both) { // each item of both kinds
      const x = balanceAnswer(a); // what the child added
      const sentence = filledSentence(abstractSentence(a), x); // "3 + 5 = 5 + 3"
      for (const tier of ["concrete", "pictorial"] as const) { // both scene tiers
        const first = praiseFor(a, true, tier); // a first try
        expect(first.startsWith(FIRST_TRY_CHEER.balance_bay), a.id).toBe(true); // Pixel's cheer
        expect(first, a.id).toContain(`You added ${x} ${tier === "pictorial" ? (x === 1 ? "dot" : "dots") : x === 1 ? "stone" : "stones"}.`); // the stones added
        expect(first, a.id).toContain(sentence); // the finished sentence
        expect(first, a.id).not.toMatch(BANNED); // process praise, never "smart"
        expect(praiseFor(a, false, tier).startsWith("You kept trying!"), a.id).toBe(true); // persistence after misses
      }
      if (a.variant === "turnaround") expect(praiseFor(a, true), a.id).toContain("the same numbers, turned around"); // the property, named
    }
  });

  it("the turn-around praise reads 3 + 5 = 5 + 3", () => { // test: the turn-around praise line, word for word
    const a = swap.find((s) => s.id === "balance_equation:turnaround-3+5")!; // 3 + 5 = 5 + ?
    expect(praiseFor(a, true)).toBe("Nice thinking! You added 3 stones. 3 + 5 = 5 + 3: the same numbers, turned around. The seesaw is level!"); // the whole line
  });
});

describe("the abstract sentence puts the box in the term's place", () => { // suite: the abstract sentence puts the box in the term's place
  it("the four shapes: a + b = b + ?, ? + b = c, a + ? = c, c = ? + b", () => { // test: the four sentence shapes
    /** Builds the pad sentence text for the item with the given id. */
    const text = (id: string) => sentenceText(abstractSentence(both.find((a) => a.id === id)!)); // the pad's sentence
    expect(text("balance_equation:turnaround-3+5")).toBe("3 + 5 = 5 + ?"); // Swap Sides
    expect(text("balance_equation:any_slot-?+3=8")).toBe("? + 3 = 8"); // the box first
    expect(text("balance_equation:any_slot-5+?=8")).toBe("5 + ? = 8"); // the box second
    expect(text("balance_equation:any_slot-8=?+3")).toBe("8 = ? + 3"); // the total first
  });

  it("the key is the answer key, it fits the pad, and it grades correct", () => { // test: the key matches the answer key, fits the pad and grades correct
    for (const a of both) { // each item of both kinds
      expect(correctEntry(a), a.id).toBe(balanceAnswer(a)); // one definition
      expect(String(correctEntry(a)).length, a.id).toBeLessThanOrEqual(abstractSentence(a).maxDigits); // fits the pad
      expect(gradeAnswer(a, answerFromEntry(a, correctEntry(a))).correct, a.id).toBe(true); // grades correct
      expect(gradeAnswer(a, answerFromEntry(a, balanceOtherSide(a))).correct, a.id).toBe(false); // the whole side is wrong
    }
  });

  it("the abstract praise shows the finished sentence", () => { // test: abstract praise shows the finished sentence
    const a = mystery.find((m) => m.id === "balance_equation:any_slot-8=?+3")!; // 8 = ? + 3
    expect(praiseFor(a, true, "abstract")).toBe("Nice thinking! You found the missing number: 8 = 5 + 3!"); // the box filled with 5
  });
});
