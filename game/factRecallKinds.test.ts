/**
 * The copy, hints, narration and grading of Five-Finger Facts (#28, `fact_recall:within_5`) and
 * Missing Number (`fact_recall:missing`), over every shipped item: the guide who hosts each (Zen in
 * Hammock Hollow, Pixel at Seesaw River), the ask at all three tiers stating the item's own numbers
 * (from `core/answerKey.ts`) and, for Missing Number, never the hidden one; the process praise
 * naming what the child did with the finished fact; the four-rung hint ladder that names only the
 * numbers on screen before the worked rung; the spoken prompt; and the writing rules.
 */

import { describe, it, expect } from "vitest"; // test runner functions
import type { Activity, HintStep } from "../core/types"; // activity and hint-step types
import { CONTENT } from "../content"; // every shipped activity
import { factAnswer, factBlank, factNumbers } from "../core/answerKey"; // answer-key readers for facts
import { FIRST_TRY_CHEER, praiseFor, skinFor, storyFor } from "./story"; // story, praise and skin lookups
import { guideFor, regionByType, regionOf } from "./guides"; // guide and region lookups
import { hintsFor } from "../content/hintLibrary"; // hint ladder builder
import { gradeAnswer } from "../player/kernel"; // answer grader

type Fact = Extract<Activity, { type: "fact_recall" }>; // a fact item
const withinFive = CONTENT.filter((a): a is Fact => a.type === "fact_recall" && a.variant === "within_5"); // Five-Finger Facts
const missing = CONTENT.filter((a): a is Fact => a.type === "fact_recall" && a.variant === "missing"); // Missing Number
const both = [...withinFive, ...missing]; // the two kinds
const TIERS = ["concrete", "pictorial", "abstract"] as const; // every tier a fact is drawn at
const RUNGS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"]; // the ladder, lightest first

/** Every whole number written as a numeral in `text`. */
function numerals(text: string): number[] {
  return [...text.matchAll(/\d+/g)].map((m) => Number(m[0])); // each run of digits
}

/** True when `text` says the number `n` as a bare numeral. */
function says(text: string, n: number): boolean {
  return numerals(text).includes(n); // not part of another number
}

/** The numbers a child can see in the sentence: the fact's two numbers, or the two around the box. */
function visible(a: Fact): number[] {
  const nums = factNumbers(a); // a, b and the result
  return nums.filter((_, i) => i !== factBlank(a)); // all but the blank
}

/** The fact written as the pad shows it, filled ("2 + 3 = 5", "8 − 2 = 6"). */
function done(a: Fact): string {
  const [x, y, z] = factNumbers(a); // the three numbers
  return `${x} ${a.fact[1] === "+" ? "+" : "−"} ${y} = ${z}`; // with the pad's sign
}

/** Words the writing rules ban: hurry and timer words, and praise of the child instead of the work. */
const BANNED = /\b(hurry|quick|quickly|fast|timer|seconds|smart|clever|genius)\b/i;

describe("the two kinds ship and who hosts them", () => { // which kinds ship and who hosts them
  it("both kinds have items: 40 Five-Finger Facts and 90 Missing Number", () => { // item counts per kind
    expect(withinFive.length).toBe(40); // 10 sums, 10 differences and the 20 zero facts within 5
    expect(missing.length).toBe(90); // 48 sums and 42 differences, each with the box first or second
  });

  // hosts per kind
  it("Five-Finger Facts is Zen's in Hammock Hollow; Missing Number is Pixel's at Seesaw River", () => {
    for (const a of withinFive) { // each Five-Finger item
      expect(regionOf(a), a.id).toBe("hammock_hollow"); // by its skill, fluency within 5
      expect(regionByType(a), a.id).toBe("hammock_hollow"); // and by type, which picks the cheer
      expect(guideFor(a), a.id).toBe("zen"); // Zen the Sloth
    }
    for (const a of missing) { // each Missing Number item
      expect(regionOf(a), a.id).toBe("balance_bay"); // by its skill, the unknown in any place
      expect(regionByType(a), a.id).toBe("balance_bay"); // and by type
      expect(guideFor(a), a.id).toBe("pixel"); // Pixel the Chameleon
    }
  });

  // number limits and the box's place
  it("Five-Finger Facts stay within 5, and Missing Number's box is the first or second number", () => {
    for (const a of withinFive) for (const n of factNumbers(a)) expect(n, a.id).toBeLessThanOrEqual(5); // all three numbers within 5
    for (const a of missing) expect([0, 1], a.id).toContain(factBlank(a)); // never the result
  });

  // piece types per tier
  it("the pieces: a hand for Five-Finger Facts, river stones for Missing Number, dots at the pictorial tier", () => {
    for (const a of withinFive) expect(skinFor(a, "counter"), a.id).toBe("hand"); // fingers on hands
    for (const a of missing) expect(skinFor(a, "counter"), a.id).toBe("stone"); // Seesaw River's stones
    for (const a of both) expect(skinFor(a, "counter", "pictorial"), a.id).toBe("dot"); // plain marks
  });
});

describe("grading: only the blank's number is correct", () => { // only the blank's number is correct
  // answer key accepted, all else refused
  it("every item accepts its answer-key number and refuses every other number from 0 to 20", () => {
    for (const a of both) { // each item
      const x = factAnswer(a); // the number for the box
      expect(gradeAnswer(a, { kind: "count", value: x }).correct, a.id).toBe(true); // the blank's number
      for (let v = 0; v <= 20; v++) if (v !== x) expect(gradeAnswer(a, { kind: "count", value: v }).correct, `${a.id} ${v}`).toBe(false); // anything else
    }
  });

  // shown numbers refused unless they equal the blank
  it("Missing Number refuses the result and the shown numbers when they differ from the blank", () => {
    for (const a of missing) { // each Missing Number item
      const x = factAnswer(a); // the blank's number
      for (const n of factNumbers(a)) if (n !== x) expect(gradeAnswer(a, { kind: "count", value: n }).correct, `${a.id} ${n}`).toBe(false); // a visible number is not the answer
    }
  });
});

describe("the ask", () => { // the guide's ask line
  for (const tier of TIERS) { // run each tier
    // ask names the visible numbers only
    it(`@ ${tier}: states the item's visible numbers in the guide's voice and never the hidden one`, () => {
      for (const a of both) { // each item
        const ask = storyFor(a, tier).ask; // what the guide says
        for (const n of visible(a)) expect(says(ask, n), `${a.id} @ ${tier}: "${ask}" names ${n}`).toBe(true); // every number on screen
        for (const n of numerals(ask)) expect(visible(a), `${a.id} @ ${tier}: "${ask}" says ${n}`).toContain(n); // and only those
        expect(ask, a.id).not.toMatch(BANNED); // no hurry words
      }
      for (const a of withinFive) expect(storyFor(a, tier).ask, a.id).toMatch(/^Mmm, slowly\./); // Zen speaks slowly and calmly
      for (const a of missing) expect(storyFor(a, tier).ask, a.id).toMatch(/^A puzzle for us!/); // Pixel sets a puzzle
    });
  }

  // props and key words per tier
  it("the concrete ask names fingers or stones, the pictorial dots, the abstract the bare fact or the box", () => {
    for (const a of withinFive) { // each Five-Finger item
      expect(storyFor(a, "concrete").ask, a.id).toMatch(/finger/); // the hands
      expect(storyFor(a, "concrete").prop, a.id).toBe("hand"); // the drawn prop beside it
      expect(storyFor(a, "pictorial").ask, a.id).toMatch(/dot/); // the tip dots
      expect(storyFor(a, "abstract").ask, a.id).toMatch(a.fact[1] === "+" ? /plus/ : /minus/); // the fact read aloud
    }
    for (const a of missing) { // each Missing Number item
      expect(storyFor(a, "concrete").ask, a.id).toMatch(/stone/); // river stones
      expect(storyFor(a, "concrete").prop, a.id).toBe("stone"); // so "Show me with stones"
      expect(storyFor(a, "pictorial").ask, a.id).toMatch(/dot/); // dots
      expect(storyFor(a, "abstract").ask, a.id).toMatch(/what number.*Put it in the box\.$/i); // the box
    }
  });

  it("reads each kind's examples word for word", () => { // exact ask wording
    /** Finds a shipped item by id (throws via non-null if absent).\nInput: an activity id. Returns: that activity. Changes nothing. */
    const find = (id: string) => both.find((a) => a.id === id)!; // a shipped item by id
    // Five-Finger sum ask wording
    expect(storyFor(find("fact_recall:within_5-2+3")).ask).toBe("Mmm, slowly. One hand holds up 2 fingers. The other holds up 3. How many fingers in all?");
    // Five-Finger take-away ask wording
    expect(storyFor(find("fact_recall:within_5-4-1")).ask).toBe("Mmm, slowly. The hand holds up 4 fingers. 1 folds down. How many fingers are still up?");
    // Missing Number sum, abstract wording
    expect(storyFor(find("fact_recall:missing-?+3=5"), "abstract").ask).toBe("A puzzle for us! What number plus 3 makes 5? Put it in the box.");
    // Missing Number difference, abstract wording
    expect(storyFor(find("fact_recall:missing-8-?=6"), "abstract").ask).toBe("A puzzle for us! 8 take away what number leaves 6? Put it in the box.");
    // Missing Number sum, concrete wording
    expect(storyFor(find("fact_recall:missing-?+3=5")).ask).toBe("A puzzle for us! The box and 3 stones make 5 stones. How many stones hide in the box?");
    // Missing Number difference, pictorial wording
    expect(storyFor(find("fact_recall:missing-?-3=5"), "pictorial").ask).toBe("A puzzle for us! The box has some dots. We take 3 away, and 5 are left. How many dots are in the box?");
  });
});

describe("the praise", () => { // praise lines
  for (const tier of TIERS) { // run each tier
    // praise names the work and the finished fact
    it(`@ ${tier}: names the work and shows the finished fact, with the region's first-try cheer`, () => {
      for (const a of both) { // each item
        const first = praiseFor(a, true, tier); // a first try
        const again = praiseFor(a, false, tier); // after a miss
        const cheer = FIRST_TRY_CHEER[regionByType(a)]; // Zen's or Pixel's cheer
        expect(first.startsWith(`${cheer} `), `${a.id}: "${first}"`).toBe(true); // the cheer leads
        expect(again.startsWith("You kept trying! "), a.id).toBe(true); // persistence is what is named
        expect(first, a.id).toContain(`${done(a)}!`); // the finished fact, every number from the answer key
        expect(first, a.id).toMatch(/You (counted|put|took|found|worked out)/); // what the child did
        expect(first, a.id).not.toMatch(BANNED); // never ability praise
      }
    });
  }

  it("Missing Number's concrete praise names the box's count", () => { // concrete praise for Missing Number
    const a = missing.find((m) => m.id === "fact_recall:missing-?+3=5")!; // ? + 3 = 5
    // sum wording
    expect(praiseFor(a, true, "concrete")).toBe("Nice thinking! You worked out that 2 stones hide in the box: 2 + 3 = 5!");
    const b = missing.find((m) => m.id === "fact_recall:missing-8-?=6")!; // 8 − ? = 6
    // difference wording
    expect(praiseFor(b, true, "concrete")).toBe("Nice thinking! You worked out that we take 2 away: 8 − 2 = 6!");
  });
});

describe("the hint ladder", () => { // four-rung hint ladder
  // rungs have speech, caption and a closing hand-back
  it("every rung has speech and a caption, and the worked rung ends with Now you try", () => {
    for (const a of both) { // each item
      const ladder = hintsFor(a); // the four rungs
      for (const r of RUNGS) { // each rung
        expect(ladder[r].speech.trim().length, `${a.id} ${r}`).toBeGreaterThan(0); // spoken
        expect(ladder[r].caption.trim().length, `${a.id} ${r}`).toBeGreaterThan(0); // on screen
        expect(ladder[r].speech, `${a.id} ${r}`).not.toMatch(BANNED); // no hurry words
      }
      expect(ladder.worked.speech, a.id).toMatch(/Now you try\.$/); // the hand back
      expect(ladder.worked.workedExample!.steps.at(-1), a.id).toBe("Now you try."); // the last step
    }
  });

  // early rungs name only shown numbers
  it("before the worked rung, a rung names only the numbers on screen, so the answer is never said early", () => {
    for (const a of both) { // each item
      const ladder = hintsFor(a); // the four rungs
      for (const r of ["nudge", "strategy", "narrowed"] as const) { // rungs before the worked one
        for (const text of [ladder[r].speech, ladder[r].caption]) { // speech and caption both checked
          for (const n of numerals(text)) expect(visible(a), `${a.id} ${r}: "${text}" says ${n}`).toContain(n); // only the shown numbers
        }
      }
    }
  });

  it("the worked rung reveals the blank's number in the finished fact", () => { // worked rung reveals the answer
    for (const a of both) { // each item
      const ladder = hintsFor(a); // the four rungs
      expect(ladder.worked.caption, a.id).toBe(`${done(a)}. Now you try!`); // the finished fact
      expect(says(ladder.worked.speech, factAnswer(a)), a.id).toBe(true); // the answer is said here
    }
  });

  it("the Missing Number ladder counts the way its blank needs", () => { // Missing Number counting direction
    /** Returns the hint ladder for a shipped Missing Number item by id.\nInput: an activity id. Returns: its four-rung ladder. Changes nothing. */
    const at = (id: string) => hintsFor(missing.find((m) => m.id === id)!); // a shipped item's ladder
    expect(at("fact_recall:missing-?+3=5").strategy.caption).toBe("Count up from 3 to 5."); // ? + 3 = 5: up from the known part
    expect(at("fact_recall:missing-2+?=5").strategy.caption).toBe("Count up from 2 to 5."); // 2 + ? = 5
    expect(at("fact_recall:missing-8-?=6").strategy.caption).toBe("Count back from 8 to 6."); // 8 − ? = 6: back to what is left
    expect(at("fact_recall:missing-?-3=5").strategy.caption).toBe("Start at 5, count on 3."); // ? − 3 = 5: put the 3 back
    // worked steps for the sum
    expect(at("fact_recall:missing-?+3=5").worked.workedExample!.steps).toEqual(["Start at 3.", "Count up to 5: 4, 5.", "That is 2 steps.", "So 2 plus 3 equals 5.", "Now you try."]);
    // worked steps for the difference
    expect(at("fact_recall:missing-8-?=6").worked.workedExample!.steps).toEqual(["Start at 8.", "Count back to 6: 7, 6.", "That is 2 steps.", "So 8 minus 2 equals 6.", "Now you try."]);
  });

  it("the Five-Finger Facts ladder holds the numbers up on fingers", () => { // Five-Finger hint wording
    /** Returns the hint ladder for a shipped Five-Finger item by id.\nInput: an activity id. Returns: its four-rung ladder. Changes nothing. */
    const at = (id: string) => hintsFor(withinFive.find((m) => m.id === id)!); // a shipped item's ladder
    expect(at("fact_recall:within_5-2+3").strategy.caption).toBe("Hold up 3, then 2 more."); // the bigger number first
    expect(at("fact_recall:within_5-4-1").strategy.caption).toBe("Hold up 4. Fold 1 down."); // fold the take-away down
    // worked steps for the take-away
    expect(at("fact_recall:within_5-4-1").worked.workedExample!.steps).toEqual(["Hold up 4 fingers.", "Fold 1 down, counting back: 3.", "3 fingers are still up.", "So 4 minus 1 equals 3.", "Now you try."]);
  });
});
