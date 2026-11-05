/**
 * Bamboo Bundler's hint ladder (#52), over every shipped item: four rungs with speech and caption;
 * the strategy names tying ten singles into one ten; the tens and ones are said only on the worked
 * rung (which ends "Now you try"); the narrowed rung rings zones the loose board really draws (the
 * Bundles rack and the tie ring); and the board's misconception, `pv.ten-not-unit`, has a correction
 * the item declares.
 */

import { describe, it, expect } from "vitest"; // vitest suite, test and assertion functions
import type { Activity, HintStep } from "../core/types"; // the activity and hint-step types
import { CONTENT } from "./index"; // every shipped activity
import { hintsFor } from "./hintLibrary"; // the hint ladder for an activity
import { composeParts } from "../core/answerKey"; // the tens and ones, defined once
import { buildBaseTenScene, ONES_ZONE, TENS_ZONE } from "../scenes/baseTenScene"; // builds the board scene and names its two zones
import { highlightedSnapIds } from "../game/Stage"; // which snap slots a hint rings
import { correctionFor } from "./misconceptions"; // the correction text for a misconception tag
import { producibleTags } from "../player/diagnose"; // the misconception tags a board can produce

type BaseTen = Extract<Activity, { type: "base_ten_compose" }>; // a base-ten item
const bundler = CONTENT.filter((a): a is BaseTen => a.type === "base_ten_compose" && a.variant === "bundle"); // Bamboo Bundler's items
const STEPS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"]; // the ladder, lightest first
/** The renderer's alias: the hint copy's "place-value mat" is the board's tens and ones zones (BaseTenBlocks). */
const ALIASES = { "place-value-mat": [TENS_ZONE, ONES_ZONE] } as const;

/** True when `text` says the number `n` as a bare numeral ("3", not "23"). */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // bounded by non-digits
}

describe("Bamboo Bundler's hint ladder", () => { // suite: the hint ladder of every Bamboo Bundler item
  it("covers the kind", () => { // test: the shipped item count
    expect(bundler.length).toBe(30); // every item is checked
  });

  it("every rung has speech and a caption; only the worked rung has the worked example, ending Now you try", () => { // test: every rung has speech and caption; only the worked rung has the example
    for (const a of bundler) { // each Bamboo Bundler item
      const h = hintsFor(a); // the ladder
      for (const step of STEPS) { // each rung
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

  it("the strategy names tying ten singles into one ten, not ready-made tens", () => { // test: the strategy rung names tying ten singles into one ten
    for (const a of bundler) { // each Bamboo Bundler item
      const s = hintsFor(a).strategy; // the strategy rung
      expect(s.speech, a.id).toContain("tie ring"); // the board's tie ring
      expect(s.caption, a.id).toBe("Ten singles tie into one ten."); // the unitising idea
      expect(`${s.speech} ${s.caption}`, a.id).not.toMatch(/long stick/); // the build board's ready-made tens are not on this board
    }
  });

  it("says the tens and ones only on the worked rung", () => { // test: tens and ones are said only on the worked rung
    for (const a of bundler) { // each Bamboo Bundler item
      const h = hintsFor(a); // the ladder
      const { tens, ones } = composeParts(a); // the answer
      for (const step of ["nudge", "strategy", "narrowed"] as const) { // the three rungs before the worked one
        const text = `${h[step].speech} ${h[step].caption}`; // the rung's words
        expect(says(text, tens), `${a.id} ${step} tens`).toBe(false); // the count of tens is not said
        if (ones > 0) expect(says(text, ones), `${a.id} ${step} ones`).toBe(false); // nor the loose ones
        expect(text, `${a.id} ${step}`).not.toMatch(/\b\d+ tens?\b/); // no "2 tens" phrase
      }
      expect(h.worked.caption, a.id).toBe(`${a.value} = ${tens} ${tens === 1 ? "ten" : "tens"} + ${ones} ${ones === 1 ? "one" : "ones"}. Now you try!`); // shown at last
      expect(says(h.worked.speech, tens), a.id).toBe(true); // and spoken
    }
  });

  it("the narrowed rung rings the Bundles rack and the tie ring the loose board draws", () => { // test: the narrowed rung rings the rack and the tie ring
    for (const a of bundler) { // each Bamboo Bundler item
      const h = hintsFor(a).narrowed; // the narrowed rung
      const scene = buildBaseTenScene(a, "concrete"); // the board it is shown over
      expect(highlightedSnapIds(h.highlight, scene.snaps, ALIASES), a.id).toEqual([TENS_ZONE, ONES_ZONE]); // both drawn zones
    }
  });

  it("declares pv.ten-not-unit, and the correction asks for the bundle", () => { // test: the item declares pv.ten-not-unit and its correction asks for a bundle
    for (const a of bundler) { // each Bamboo Bundler item
      expect(producibleTags(a), a.id).toContain("pv.ten-not-unit"); // the board can produce it
      expect(a.misconceptionTags ?? [], a.id).toContain("pv.ten-not-unit"); // and the item carries it
    }
    const c = correctionFor("pv.ten-not-unit"); // the correction shown
    expect(c?.caption).toMatch(/bundle/i); // it asks for a bundle
  });
});
