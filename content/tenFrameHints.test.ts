/**
 * The hint ladders of the curriculum's ten-frame kinds (content/hintLibrary.ts tenFrameKindHints),
 * over every shipped item: four rungs, each with spoken and on-screen words; the answer said only on
 * the worked rung, which ends "Now you try"; the narrowed rung's glow on real cells that point at the
 * move (the next space, the last one in, the spaces to fill or empty); the abstract tier's sentence.
 */
import { describe, it, expect } from "vitest";
import type { Activity, HintStep } from "../core/types"; // activity and hint-step types
import { CONTENT } from "./index"; // every shipped activity
import { hintsFor } from "./hintLibrary"; // hint ladder builder
import { frameChange, framePrefill } from "../core/answerKey"; // answer-key helpers for frames
import { gradeAnswer } from "../player/kernel"; // answer grader
// abstract-tier sentence helpers
import { abstractHint, abstractSentence, answerFromEntry, correctEntry, sentenceText } from "../manipulatives/abstractSentence";

type TenFrame = Extract<Activity, { type: "ten_frame_build" }>; // the ten-frame items

/** The shipped items of the four kinds. */
const ITEMS = CONTENT.filter(
  (a): a is TenFrame => a.type === "ten_frame_build" && ["scatter", "fill_to", "join", "separate"].includes(a.variant ?? ""), // the four kinds
);

const EARLY: HintStep[] = ["nudge", "strategy", "narrowed"]; // the rungs that must not give the answer

/** True when `text` says the number `n` as a whole number. */
function says(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text); // n with no digit either side
}

describe("ten-frame kind ladders", () => { // ladders for the four kinds
  it("covers all four kinds", () => { // all four kinds ship
    expect(new Set(ITEMS.map((a) => a.variant))).toEqual(new Set(["scatter", "fill_to", "join", "separate"])); // every kind shipped
  });

  // rungs have words, only worked has steps
  it("every rung has speech and a caption; only worked has steps, and it ends with Now you try", () => {
    for (const a of ITEMS) { // each item
      const h = hintsFor(a); // the ladder
      for (const step of [...EARLY, "worked"] as HintStep[]) { // each rung in order
        expect(h[step].step).toBe(step); // the right rung
        expect(h[step].speech.trim().length, `${a.id} ${step}`).toBeGreaterThan(0); // spoken words
        expect(h[step].caption.trim().length, `${a.id} ${step}`).toBeGreaterThan(0); // on-screen words
      }
      for (const step of EARLY) expect(h[step].workedExample, `${a.id} ${step}`).toBeUndefined(); // no worked example early
      expect(h.worked.speech).toMatch(/Now you try\.$/); // the worked rung hands back
      expect(h.worked.caption).toMatch(/Now you try!$/); // worked caption hands back
      expect(h.worked.workedExample!.steps.at(-1)).toBe("Now you try."); // and so do its steps
    }
  });

  // answer is said only on the worked rung
  it("the answer is said only on the worked rung (when it is not one of the given numbers)", () => {
    let checked = 0; // items where the answer differs from every number the child is told
    for (const a of ITEMS) { // each item
      const given = [framePrefill(a), Math.abs(frameChange(a)), 1]; // the numbers in the ask (and "one")
      if (given.includes(a.target)) continue; // saying a given number is not a leak
      const h = hintsFor(a); // the ladder
      for (const step of EARLY) { // each early rung
        expect(says(h[step].speech, a.target), `${a.id} ${step} speech`).toBe(false); // never spoken early
        expect(says(h[step].caption, a.target), `${a.id} ${step} caption`).toBe(false); // never shown early
      }
      expect(says(h.worked.speech, a.target), `${a.id} worked`).toBe(true); // the worked rung shows it
      checked += 1; // count this item as checked
    }
    expect(checked).toBeGreaterThan(40); // most items are checked
  });

  it("the narrowed glow points at the move, on cells that exist", () => { // narrowed glow lands on real cells
    for (const a of ITEMS) { // each item
      const hl = hintsFor(a).narrowed.highlight; // the glow
      expect(hl?.kind, a.id).toBe("pulse-cells"); // on the frame's cells
      if (hl?.kind !== "pulse-cells") continue; // narrow for the checker
      for (const c of hl.cells) expect(c >= 0 && c < a.frames * 10, `${a.id} cell ${c}`).toBe(true); // a real cell, on one frame or two
      const start = framePrefill(a); // pieces at the start
      if (a.variant === "join") expect(hl.cells).toEqual(Array.from({ length: a.target - start }, (_, i) => start + i)); // the spaces to fill
      if (a.variant === "separate") expect(hl.cells).toEqual(Array.from({ length: start - a.target }, (_, i) => a.target + i)); // the last ones in
      if (a.variant === "fill_to") expect(hl.cells).toEqual([a.target > start ? start : start - 1]); // the next space, or the last banana
      if (a.variant === "scatter") expect(hl.cells).toHaveLength(a.target); // one space per firefly
    }
  });
});

describe("ten-frame kind sentences (abstract tier)", () => { // abstract-tier sentences
  /** Shorthand for an item of the kind with these numbers. */
  const find = (variant: string, start: number | undefined, target: number) =>
    ITEMS.find((a) => a.variant === variant && a.start === start && a.target === target)!; // that item

  // sentence shape per kind
  it("join is start + more, separate is start − off, fill_to is start ± 1, scatter keeps the 5 and 10 anchors", () => {
    expect(sentenceText(abstractSentence(find("join", 4, 7)))).toBe("4 + 3 = ?"); // Hop On the Log
    expect(sentenceText(abstractSentence(find("separate", 7, 5)))).toBe("7 − 2 = ?"); // Hop Off the Log
    expect(sentenceText(abstractSentence(find("fill_to", 4, 5)))).toBe("4 + 1 = ?"); // one more
    expect(sentenceText(abstractSentence(find("fill_to", 4, 3)))).toBe("4 − 1 = ?"); // one less
    expect(sentenceText(abstractSentence(find("scatter", undefined, 7)))).toBe("5 + 2 = ?"); // the ten-frame's landmarks
  });

  // sentence is true for its key and grades only the key
  it("every item's sentence is true for its key, fits the pad, and grades only the key", () => {
    for (const a of ITEMS) { // each item
      const s = abstractSentence(a); // the sentence
      const key = correctEntry(a); // the box's number
      expect(key).toBe(a.target); // the count on the frame
      expect(String(key).length).toBeLessThanOrEqual(s.maxDigits); // fits the pad
      const [x, o, y] = s.tokens; // "x op y = ?"
      expect(x.kind === "number" && y.kind === "number" && o.kind === "operator").toBe(true); // a sum or difference
      if (x.kind === "number" && y.kind === "number" && o.kind === "operator") expect(o.symbol === "-" ? x.value - y.value : x.value + y.value, a.id).toBe(key); // true sentence
      expect(gradeAnswer(a, answerFromEntry(a, key)).correct).toBe(true); // the key grades
      expect(gradeAnswer(a, answerFromEntry(a, key + 1)).correct).toBe(false); // a neighbour does not
    }
  });

  it("the abstract hints keep the answer for the worked rung", () => { // abstract hints hold the answer back
    for (const a of ITEMS) { // each item
      const h = hintsFor(a); // the board ladder
      const given = abstractSentence(a).tokens.flatMap((t) => (t.kind === "number" ? [t.value] : [])); // numbers in the sentence
      if (given.includes(a.target)) continue; // a given number is not a leak
      for (const step of EARLY) { // each early rung
        const r = abstractHint(a, h[step]); // said about the sentence
        expect(says(r.speech, a.target) || says(r.caption, a.target), `${a.id} ${step}`).toBe(false); // no answer early
      }
      expect(says(abstractHint(a, h.worked).caption, a.target)).toBe(true); // the worked rung fills the box
    }
  });
});
