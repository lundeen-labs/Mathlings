/**
 * The hint ladders of Coconut Spill (#32) and Under the Leaf (#33), over every shipped item: four
 * rungs with speech and caption, the missing part said only on the worked rung (which ends "Now you
 * try"), "ten" never said unless the whole is ten, and the narrowed rung's highlight pointing at
 * something the item's board really draws.
 */

import { describe, it, expect } from "vitest"; // vitest test API
import type { Activity, HintStep } from "../core/types"; // activity and hint-step types
import { CONTENT } from "./index"; // all shipped items
import { hintsFor } from "./hintLibrary"; // builds the hint ladder for an item
import { missingPart, wholeOf } from "../core/answerKey"; // answer-key helpers
import { buildMakeTenScene } from "../scenes/makeTenScene"; // make-ten scene builder
import { highlightedSnapIds } from "../game/Stage"; // which snaps the stage rings
import { correctionFor } from "./misconceptions"; // the line said after a mistake
import { producibleTags } from "../player/diagnose"; // mistake tags a board can produce

type MakeTen = Extract<Activity, { type: "make_ten" }>; // a make-ten item
const kinds = CONTENT.filter((a): a is MakeTen => a.type === "make_ten" && (a.variant === "spill" || a.variant === "hidden")); // the two new kinds
const STEPS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"]; // the ladder, lightest first

/** True when `text` says the number `n` as a word-bounded numeral ("3", not "13"). */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // a bare numeral, not part of another number
}

describe("Coconut Spill and Under the Leaf hint ladders", () => { // suite: the two kinds' ladders
  it("covers both kinds", () => { // test: both kinds are covered
    expect(kinds.some((a) => a.variant === "spill")).toBe(true); // Coconut Spill items are checked
    expect(kinds.some((a) => a.variant === "hidden")).toBe(true); // Under the Leaf items are checked
  });

  it("every rung has speech and a caption; only the worked rung has the worked example, ending Now you try", () => { // test: rung shape and the worked ending
    for (const a of kinds) { // each item of the two kinds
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

  it("says the missing part only on the worked rung (unless it is already a number on the board)", () => { // test: missing part only on the worked rung
    for (const a of kinds) { // each item
      const h = hintsFor(a); // the ladder
      const c = missingPart(a); // the answer
      const printed = c === a.addend || c === wholeOf(a); // the answer equals a number the board already shows
      for (const step of ["nudge", "strategy", "narrowed"] as const) { // the three early rungs
        if (!printed) expect(says(`${h[step].speech} ${h[step].caption}`, c), `${a.id} ${step}`).toBe(false); // no leak
      }
      expect(says(`${h.worked.speech} ${h.worked.caption}`, c), a.id).toBe(true); // the worked rung shows it
      expect(h.worked.caption, a.id).toContain(`${a.addend} and ${c} make ${wholeOf(a)}`); // the whole sentence of parts
    }
  });

  it("never says ten unless the whole is ten", () => { // test: ten only when the whole is ten
    for (const a of kinds) { // each item
      if (wholeOf(a) === 10) continue; // ten is the whole: saying it is right
      const h = hintsFor(a); // the ladder
      for (const step of STEPS) { // each rung
        const text = `${h[step].speech} ${h[step].caption} ${(h[step].workedExample?.steps ?? []).join(" ")}`; // every word of the rung
        expect(text, `${a.id} ${step}`).not.toMatch(/\bten\b|(^|[^0-9])10([^0-9]|$)/i); // no ten in a whole of 3-9
      }
    }
  });

  it("the narrowed highlight rings something this item's board draws: the second shell's spaces, or the leaf", () => { // test: narrowed highlight rings real spaces
    for (const a of kinds) { // each item
      const hl = hintsFor(a).narrowed.highlight; // the directive
      expect(hl, a.id).toBeDefined(); // the narrowed rung points somewhere
      const scene = buildMakeTenScene(a, "concrete"); // the board it is shown over
      const ringed = highlightedSnapIds(hl, scene.snaps); // what the stage would ring
      if (a.variant === "hidden") { // hidden kind
        expect(ringed, a.id).toEqual(["leaf"]); // the whole leaf, never the hidden spaces one by one
      } else { // spill kind
        expect(ringed, a.id).toHaveLength(missingPart(a)); // the second shell's spaces
        expect(ringed.every((id) => scene.snaps.find((s) => s.id === id)!.a11yLabel.startsWith("second shell")), a.id).toBe(true); // all of them in the second shell
      }
    }
  });

  it("every correction the board can bring up is true of it (no ten for a whole that is not ten)", () => { // test: corrections are true of the board
    for (const a of kinds) { // each item
      for (const tag of producibleTags(a)) { // each mistake the board can produce
        const c = correctionFor(tag); // the line said after that mistake
        expect(c, `${a.id} ${tag}`).toBeDefined(); // every tag has one
        if (wholeOf(a) !== 10 && tag !== "maketen.filled-to-ten-total") { // only when ten would be wrong
          expect(`${c!.speech} ${c!.caption}`, `${a.id} ${tag}`).not.toMatch(/\bten\b/i); // never "ten" on a whole of 3-9
        }
      }
    }
  });
});
