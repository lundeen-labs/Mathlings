/**
 * The copy of Number Showdown (#15) and Count and Compare, over every shipped item: Beaker the
 * Monkey hosts both in Banana Grove; Number Showdown's ask states both numerals; Count and
 * Compare's ask states the numeral and never the bunch's count; the process praise names the
 * comparison in the item's numbers (from the answer key); the corrections say "side", never
 * "bunch" alone; the spoken prompt matches; the grader takes the answer key's side; and the
 * writing rules hold.
 */

import { describe, it, expect } from "vitest"; // test runner API
import type { Activity } from "../core/types"; // Activity type for compare items
import { CONTENT } from "../content"; // every shipped item
import { compareAnswer } from "../core/answerKey"; // the side with more, defined once
import { FIRST_TRY_CHEER, praiseFor, storyFor } from "./story"; // the guide's ask and praise
import { guideFor, regionOf } from "./guides"; // who hosts it, and where
import { gradeAnswer } from "../player/kernel"; // the grader
import { diagnose } from "../player/diagnose"; // the misconception the grader reports
import { correctionFor } from "../content/misconceptions"; // the guide's correction for it

type Compare = Extract<Activity, { type: "compare_quantity" }>; // a compare item
const showdown = CONTENT.filter((a): a is Compare => a.type === "compare_quantity" && a.variant === "numerals"); // Number Showdown
const countCompare = CONTENT.filter((a): a is Compare => a.type === "compare_quantity" && a.variant === "numeral_vs_group"); // Count and Compare
const both = [...showdown, ...countCompare]; // the two kinds

/** True when `text` says the number `n` as a bare numeral. */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // not part of another number
}

/** Words the writing rules ban: hurry and timer words, and praise of the child instead of the work. */
const BANNED = /\b(hurry|quick|quickly|fast|timer|seconds|smart|clever|genius)\b/i;

describe("who hosts the two kinds", () => { // which guide hosts the two kinds
  it("both are Beaker's, in Banana Grove", () => { // both are Beaker's, in Banana Grove
    for (const a of both) { // check each item
      expect(regionOf(a), a.id).toBe("number_meadow"); // Banana Grove
      expect(guideFor(a), a.id).toBe("beaker"); // Beaker the Monkey
    }
  });
});

describe("the ask states the item's numbers", () => { // the ask states the item's numbers
  it("Number Showdown names both numerals", () => { // Number Showdown names both numerals
    for (const a of showdown) { // check each Number Showdown item
      const ask = storyFor(a).ask; // the guide's ask
      expect(ask, a.id).toContain(`${a.a} and ${a.b}`); // both numerals, in board order
      expect(ask, a.id).toMatch(/Which number is more\? Or are they the same\?$/); // the question
    }
  });

  it("Count and Compare names the numeral, never the bunch's count", () => { // Count and Compare names the numeral, not the count
    for (const a of countCompare) { // check each Count and Compare item
      const ask = storyFor(a).ask; // the guide's ask
      expect(ask, a.id).toContain(`My sign says ${a.a}.`); // the numeral
      const others = ask.replace(`My sign says ${a.a}.`, ""); // the rest of the ask
      expect(says(others, a.b), a.id).toBe(false); // the bunch's count is counted, not told
    }
  });

  it("the ask is the same at every tier (one board for each kind)", () => { // the ask is the same at every tier
    for (const a of both) { // check each item
      expect(storyFor(a, "pictorial").ask, a.id).toBe(storyFor(a, "concrete").ask); // single-tier kinds
      expect(storyFor(a, "abstract").ask, a.id).toBe(storyFor(a, "concrete").ask); // single-tier kinds
    }
  });
});

describe("the praise names the comparison the child made", () => { // praise names the comparison made
  it("in the item's numbers, with Banana Grove's cheer on a first try", () => { // praise uses the item's numbers and the first-try cheer
    for (const a of both) { // check each item
      const want = compareAnswer(a); // the right side
      const first = praiseFor(a, true); // first-try praise
      const later = praiseFor(a, false); // after misses
      expect(first.startsWith(`${FIRST_TRY_CHEER.number_meadow} `), a.id).toBe(true); // Beaker's cheer
      expect(later.startsWith("You kept trying! "), a.id).toBe(true); // the persistence
      if (want === "equal") expect(first, a.id).toContain(a.variant === "numerals" ? `${a.a} and ${a.b} are the same` : `${a.b} is the same as ${a.a}`); // the match
      else expect(first, a.id).toContain(`${Math.max(a.a, a.b)} is more than ${Math.min(a.a, a.b)}`); // the bigger side
      if (a.variant === "numeral_vs_group") expect(first, a.id).toContain(`You counted ${a.b} banana`); // what the child counted
      expect(first, a.id).not.toMatch(BANNED); // process praise only
    }
  });
});

describe("grading, diagnosis and correction", () => { // grading, diagnosis and correction
  it("the grader takes exactly the answer key's side", () => { // the grader takes the answer key's side
    for (const a of both) { // check each item
      for (const value of ["a", "b", "equal"] as const) { // try each possible choice
        expect(gradeAnswer(a, { kind: "choice", value }).correct, `${a.id} ${value}`).toBe(value === compareAnswer(a)); // one right choice
      }
    }
  });

  it("every wrong choice has a correction whose words fit a numeral board", () => { // each wrong choice has a numeral-board correction
    for (const a of both) { // check each item
      for (const value of ["a", "b", "equal"] as const) { // try each possible choice
        if (value === compareAnswer(a)) continue; // only wrong choices are diagnosed
        const c = correctionFor(diagnose(a, { kind: "choice", value })); // the guide's correction
        expect(c, `${a.id} ${value}`).toBeDefined(); // every wrong choice is named
        expect(`${c?.speech} ${c?.caption}`, `${a.id} ${value}`).not.toMatch(/bunch|line them up/i); // no bunches on a numeral board
      }
    }
  });
});

describe("the spoken prompt and the writing rules", () => { // spoken prompt and writing rules
  it("no hurry or timer words, no praise of the child", () => { // no hurry words and no praise of the child
    for (const a of both) { // check each item
      expect(storyFor(a).ask, a.id).not.toMatch(BANNED); // the ask
      expect(praiseFor(a, true), a.id).not.toMatch(BANNED); // the praise
    }
  });
});
