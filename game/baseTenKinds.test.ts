/**
 * The copy, skins and board of Bamboo Bundler (#52), over every shipped item: Atlas hosts it at Tower
 * Cliffs on the "bundler" board; the ask at both scene tiers states the item's own number and the
 * 10 sticks the tie ring takes, never how many tens to tie; the process praise names the bundles tied
 * and the sticks left loose with the answer key's numbers; the pieces wear the loose-stick and bundle
 * skins (a distinct shape each); the screen-reader names follow the skins; the abstract sentence is
 * one 10 per bundle; and the writing rules hold (no hurry words, no ability praise).
 */

import { describe, it, expect } from "vitest"; // test runner functions
import type { Activity } from "../core/types"; // the activity type
import { CONTENT } from "../content"; // the shipped item list
import { composeParts } from "../core/answerKey"; // the tens and ones, defined once
import { FIRST_TRY_CHEER, pieceLabel, praiseFor, skinFor, storyFor } from "./story"; // the story copy, cheers, labels and skins under test
import { boardThemeFor, guideFor, regionOf } from "./guides"; // guide, board theme and region lookups
import { abstractSentence, answerFromEntry, correctEntry, sentenceText } from "../manipulatives/abstractSentence"; // the pad's sentence and the Answer a typed number commits
import { gradeAnswer } from "../player/kernel"; // the grader

type BaseTen = Extract<Activity, { type: "base_ten_compose" }>; // a base-ten item
const bundler = CONTENT.filter((a): a is BaseTen => a.type === "base_ten_compose" && a.variant === "bundle"); // Bamboo Bundler's items

/** True when `text` says the number `n` as a bare numeral (not part of another number). */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // bounded by non-digits
}

/** Words the writing rules ban: hurry and timer words, and praise of the child instead of the work. */
const BANNED = /\b(hurry|quick|quickly|fast|timer|seconds|smart|clever|genius)\b/i;

describe("who hosts Bamboo Bundler", () => { // who hosts Bamboo Bundler
  it("is Atlas's, at Tower Cliffs, on the bundler board", () => { // Atlas hosts it at Tower Cliffs on the bundler board
    expect(bundler.length).toBeGreaterThan(0); // the kind is shipped
    for (const a of bundler) { // every Bundler item
      expect(regionOf(a), a.id).toBe("place_valley"); // Tower Cliffs, by its place-value skill
      expect(guideFor(a), a.id).toBe("atlas"); // Atlas the Gorilla
      expect(boardThemeFor(a), a.id).toBe("bundler"); // the rack, tie ring and loose pile
    }
    expect(boardThemeFor({ id: "b", type: "base_ten_compose", value: 34, skills: ["s"], cpa: "concrete", promptAudio: "a" })).toBe("cliff"); // the build board is unchanged
  });
});

describe("the ask", () => { // the ask copy
  // the ask states the number and 10 sticks, never the tens count
  it("states the number and the 10 sticks the ring takes, never how many tens, at both tiers", () => {
    for (const a of bundler) { // every Bundler item
      const { tens } = composeParts(a); // the tens to tie: the task, never said
      const concrete = storyFor(a, "concrete"); // the story board
      const pictorial = storyFor(a, "pictorial"); // the ink drawing
      expect(concrete.ask, a.id).toBe( // concrete ask matches the board's words exactly
        // the exact concrete ask text
        `Let's build ${a.value} together. These bamboo sticks are loose. Put 10 sticks in the tie ring. They tie into one bundle of ten.`,
      ); // Atlas's steady voice, the board's words
      // ink tier ask matches the board's words exactly
      expect(pictorial.ask, a.id).toBe(`Let's draw ${a.value}! Put 10 marks in the tie ring. They tie into one ten.`); // the marks
      expect(concrete.prop).toBe("bundle"); // the drawn prop is a tied bundle
      expect(pictorial.prop).toBe("tiedmarks"); // or ten marks in a loop
      for (const ask of [concrete.ask, pictorial.ask]) { // both tier asks
        if (tens !== 1 && tens !== 10) expect(says(ask, tens), `${a.id} ${ask}`).toBe(false); // the count of tens is not given away
        expect(ask, a.id).not.toMatch(BANNED); // no hurry, no ability praise
      }
    }
  });

});

describe("the praise", () => { // the praise copy
  it("names the bundles tied and the sticks left loose, in the answer key's numbers", () => { // praise names bundles tied and sticks left loose
    for (const a of bundler) { // every Bundler item
      const { tens, ones } = composeParts(a); // what a correct board holds
      const first = praiseFor(a, true, "concrete"); // a first try on the story board
      expect(first.startsWith(`${FIRST_TRY_CHEER.place_valley} `), a.id).toBe(true); // Atlas's cheer names the work
      const tensWord = `${tens} ${tens === 1 ? "ten" : "tens"}`; // "2 tens"
      if (ones === 0) { // exact fit: no loose sticks
        expect(first, a.id).toContain(`You tied ${tens} ${tens === 1 ? "bundle" : "bundles"} of ten. ${tensWord} make ${a.value}!`); // nothing loose
      } else { // some ones left loose
        expect(first, a.id).toContain(`You tied ${tens} ${tens === 1 ? "bundle" : "bundles"} of ten and added ${ones} more ${ones === 1 ? "stick" : "sticks"}.`); // the bundles and the sticks added untied
        expect(first, a.id).toContain(`${tensWord} and ${ones} ${ones === 1 ? "one" : "ones"} make ${a.value}!`); // the place-value sentence
      }
      const drawn = praiseFor(a, false, "pictorial"); // after a miss, on the ink drawing
      expect(drawn.startsWith("You kept trying! "), a.id).toBe(true); // the persistence is named
      expect(drawn, a.id).toContain(`You tied ${tens} ${tens === 1 ? "ten" : "tens"} of marks`); // the marks, not sticks
      expect(praiseFor(a, true, "abstract"), a.id).toContain(`${sentenceText(abstractSentence(a)).replace("?", String(a.value))}`); // the finished sentence
      for (const p of [first, drawn]) expect(p, a.id).not.toMatch(BANNED); // process praise only
    }
  });
});

describe("the pieces", () => { // the pieces
  // skins at each tier, build board unchanged
  it("wear the loose-stick and bundle skins at each tier, and the build board keeps nuts and bamboo", () => {
    const a = bundler[0]; // any Bamboo Bundler item
    expect(skinFor(a, "unit", "concrete")).toBe("cane"); // a loose bamboo stick
    expect(skinFor(a, "rod", "concrete")).toBe("bundle"); // ten sticks tied
    expect(skinFor(a, "unit", "pictorial")).toBe("mark"); // one ink mark
    expect(skinFor(a, "rod", "pictorial")).toBe("tiedmarks"); // ten marks in a loop
    const build: Activity = { id: "b", type: "base_ten_compose", value: 34, skills: ["s"], cpa: "concrete", promptAudio: "a" }; // the build board
    expect(skinFor(build, "unit", "concrete")).toBe("nut"); // unchanged
    expect(skinFor(build, "rod", "concrete")).toBe("bamboo"); // unchanged
  });

  it("are named in the skin's words for a screen reader, each one unique", () => { // labels read in the skin's words and stay unique
    expect(pieceLabel("one cube 3", "unit", "cane")).toBe("bamboo stick 3"); // a tray stick
    expect(pieceLabel("one cube 4 from a ten", "unit", "cane")).toBe("bamboo stick 4 from a bundle"); // an untied stick
    expect(pieceLabel("ten rod 2 (ten ones joined)", "rod", "bundle")).toBe("bamboo bundle of ten 2 (ten sticks tied)"); // a tied bundle
    expect(pieceLabel("one cube 3", "unit", "mark")).toBe("mark 3"); // the ink drawing
    expect(pieceLabel("ten rod 1 (ten ones joined)", "rod", "tiedmarks")).toBe("ten of marks 1 (ten marks tied)"); // a tied ten in ink
  });
});

describe("the abstract tier", () => { // the abstract tier
  it("writes one 10 per bundle, then the loose ones, and only the number grades correct", () => { // one 10 per bundle then loose ones; only the number grades correct
    for (const a of bundler) { // every Bundler item
      const { tens, ones } = composeParts(a); // the parts
      const terms = [...Array.from({ length: tens }, () => "10"), ...(ones > 0 ? [String(ones)] : [])]; // "10 + 10 + 3"
      expect(sentenceText(abstractSentence(a)), a.id).toBe(`${terms.join(" + ")} = ?`); // the sentence on the pad
      expect(correctEntry(a), a.id).toBe(a.value); // the box is the number
      expect(gradeAnswer(a, answerFromEntry(a, a.value)).correct, a.id).toBe(true); // typing it ties every ten
    }
    expect(sentenceText(abstractSentence(bundler.find((x) => x.value === 23)!))).toBe("10 + 10 + 3 = ?"); // the worked example
    expect(sentenceText(abstractSentence(bundler.find((x) => x.value === 30)!))).toBe("10 + 10 + 10 = ?"); // no "+ 0"
  });
});
