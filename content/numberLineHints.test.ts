/**
 * The hint ladders of Banana Grove's counting kinds on the number line (content/hintLibrary.ts
 * numberLineKindHints), over every shipped item: four rungs, each with spoken and on-screen words;
 * the landing said only on the worked rung, which ends "Now you try"; the narrowed glow on real
 * stops of the item's own line (every ten on the vine of tens); and the abstract tier's re-said rungs.
 */
import { describe, it, expect } from "vitest";
import type { Activity, HintStep } from "../core/types"; // activity and hint-step types
import { CONTENT } from "./index"; // all shipped items
import { hintsFor } from "./hintLibrary"; // builds the hint ladder for an item
import { buildNumberLineScene } from "../scenes/numberLineScene"; // number-line scene builder
import { highlightedSnapIds } from "../game/Stage"; // which snaps the stage rings
import { abstractHint, abstractSentence } from "../manipulatives/abstractSentence"; // abstract-tier sentence and hint

type Line = Extract<Activity, { type: "number_line_jump" }>; // the number-line items

/** The shipped items of the three counting kinds. */
const ITEMS = CONTENT.filter(
  (a): a is Line => a.type === "number_line_jump" && ["count_on_from", "decades", "count_back"].includes(a.variant ?? ""), // the three kinds
);

const EARLY: HintStep[] = ["nudge", "strategy", "narrowed"]; // the rungs that must not give the answer

/** True when `text` says the number `n` as a whole number. */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // n with no digit either side
}

/** Hurry words and timers the writing rules ban from every line a child hears. */
const HURRY = /\b(quick|quickly|hurry|fast|timer|seconds?|before time)\b/i;

describe("number-line counting kind ladders", () => { // suite: counting-kind ladders
  it("covers all three kinds", () => { // test: all three kinds ship
    expect(new Set(ITEMS.map((a) => a.variant))).toEqual(new Set(["count_on_from", "decades", "count_back"])); // every kind shipped
  });

  it("every rung has speech and a caption; only worked has steps, and it ends with Now you try", () => { // test: rung shape and the worked ending
    for (const a of ITEMS) { // each item
      const h = hintsFor(a); // the ladder
      for (const step of [...EARLY, "worked"] as HintStep[]) { // each rung
        expect(h[step].step).toBe(step); // the right rung
        expect(h[step].speech.trim().length, `${a.id} ${step}`).toBeGreaterThan(0); // spoken words
        expect(h[step].caption.trim().length, `${a.id} ${step}`).toBeGreaterThan(0); // on-screen words
        expect(`${h[step].speech} ${h[step].caption}`).not.toMatch(HURRY); // no hurry words
      }
      for (const step of EARLY) expect(h[step].workedExample, `${a.id} ${step}`).toBeUndefined(); // no worked example early
      expect(h.worked.speech).toMatch(/Now you try\.$/); // the worked rung hands back
      expect(h.worked.caption).toMatch(/Now you try!$/); // the caption hands back too
      expect(h.worked.workedExample!.steps.at(-1)).toBe("Now you try."); // and so do its steps
    }
  });

  it("the landing is said only on the worked rung (a climb from the ground names its knot in the ask)", () => { // test: landing said only on worked
    let checked = 0; // items where the landing is the unknown // count of items fully checked
    for (const a of ITEMS) { // each item
      const h = hintsFor(a); // the ladder
      expect(says(h.worked.speech, a.target), `${a.id} worked`).toBe(true); // the worked rung shows it
      if (a.variant === "decades" && a.start === 0) continue; // the knot to reach is given in the ask
      for (const step of EARLY) { // each early rung
        expect(says(h[step].speech, a.target), `${a.id} ${step} speech`).toBe(false); // never spoken early
        expect(says(h[step].caption, a.target), `${a.id} ${step} caption`).toBe(false); // never shown early
      }
      checked += 1; // this item was checked
    }
    expect(checked).toBeGreaterThan(50); // most items are checked
  });

  it("the worked rung counts every stop on the way, in order", () => { // test: worked rung counts every stop
    const on = ITEMS.find((a) => a.id === "number_line_jump:count_on_from-7-10")!; // 7, three on
    expect(hintsFor(on).worked.speech).toBe("Watch: I start on 7 and count on 3: 8, 9, 10. I land on 10. Now you try."); // exact worked speech for count-on
    const tens = ITEMS.find((a) => a.id === "number_line_jump:decades-30-50")!; // 30, two tens on
    expect(hintsFor(tens).worked.speech).toBe("Watch: I start on 30 and count on by tens: 40, 50. I land on 50. Now you try."); // exact worked speech for tens
    const back = ITEMS.find((a) => a.id === "number_line_jump:count_back-15-12")!; // 15, three back
    expect(hintsFor(back).worked.speech).toBe("Watch: I start on 15 and count back 3: 14, 13, 12. I land on 12. Now you try."); // exact worked speech for count-back
  });

  it("the narrowed glow rings real stops of the item's own line, from the start to the landing", () => { // test: narrowed glow rings real stops
    for (const a of ITEMS) { // each item
      const hl = hintsFor(a).narrowed.highlight; // the glow
      expect(hl?.kind, a.id).toBe("pulse-ticks"); // on the line's stops
      if (hl?.kind !== "pulse-ticks") continue; // narrow for the checker
      const tick = a.tick ?? 1; // the gap between stops
      expect(hl.from % tick, a.id).toBe(0); // a real stop
      expect(hl.to % tick, a.id).toBe(0); // a real stop
      const scene = buildNumberLineScene(a, "concrete"); // the item's own board
      const ringed = highlightedSnapIds(hl, scene.snaps); // the stops the Stage rings
      const lo = Math.min(a.start, a.target); // the path's low end
      const hops = Math.abs(a.target - a.start) / tick; // stops moved
      expect(ringed, a.id).toHaveLength(hops + 1); // one ring per stop on the path, the start included
      expect(ringed[0]).toBe(`tick-${lo}`); // from the low end
      expect(ringed.at(-1)).toBe(`tick-${Math.max(a.start, a.target)}`); // to the high end
    }
  });
});

describe("number-line counting kinds at the abstract tier", () => { // suite: abstract tier
  it("the re-said rungs keep the landing for the worked rung and never name the board", () => { // test: re-said rungs keep the landing for worked
    for (const a of ITEMS) { // each item
      const h = hintsFor(a); // the board ladder
      const printed = abstractSentence(a).tokens.flatMap((t) => (t.kind === "number" ? [t.value] : [])); // numbers in the sentence
      for (const step of EARLY) { // each early rung
        const r = abstractHint(a, h[step]); // said about the sentence
        expect(`${r.speech} ${r.caption}`, `${a.id} ${step}`).not.toMatch(/hop|stone|knot|vine|coconut|palm/i); // the pad shows no board
        if (!printed.includes(a.target)) expect(says(r.speech, a.target) || says(r.caption, a.target), `${a.id} ${step}`).toBe(false); // no answer early
      }
      expect(says(abstractHint(a, h.worked).caption, a.target)).toBe(true); // the worked rung fills the box
    }
  });
});
