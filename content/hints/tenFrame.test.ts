import { describe, it, expect } from "vitest";
import { tenFrameHints } from "./tenFrame";
import { hintsFor } from "../hintLibrary";
import { CONTENT } from "../index";
import { kindKey } from "../../core/kind";
import type { ActivityOf, HintStep } from "../../core/types";
import { BANNED_CHILD_WORDS } from "../../story/terms";

type TenFrame = ActivityOf<"ten_frame_build">;
const STEPS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"];
const WAVE_1A = ["ten_frame_build:scatter", "ten_frame_build:fill_to", "ten_frame_build:join"];
const items = CONTENT.filter((c): c is TenFrame => c.type === "ten_frame_build" && WAVE_1A.includes(kindKey(c)));
const saysNumber = (n: number) => new RegExp(String.raw`(^|[^\d])${n}([^\d]|$)`);
const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter((s) => s.trim() !== "");

describe("tenFrameHints: the Wave 1a kinds", () => {
  it("covers every item of the three kinds with all four rungs, words to say and to show", () => {
    expect(new Set(items.map((i) => kindKey(i)))).toEqual(new Set(WAVE_1A));
    for (const item of items) {
      const hints = tenFrameHints(item);
      expect(hintsFor(item)).toEqual(hints); // the library dispatches here
      for (const step of STEPS) {
        expect(hints[step].step, item.id).toBe(step);
        expect(hints[step].speech.trim().length, `${item.id} ${step}`).toBeGreaterThan(0);
        expect(hints[step].caption.trim().length, `${item.id} ${step}`).toBeGreaterThan(0);
      }
      expect(hints.worked.workedExample?.steps.at(-1), item.id).toBe("Now you try.");
      for (const step of ["nudge", "strategy", "narrowed"] as const) expect(hints[step].workedExample, item.id).toBeUndefined();
    }
  });

  it("never says the answer before the worked rung", () => {
    for (const item of items) {
      const hints = tenFrameHints(item);
      for (const step of ["nudge", "strategy", "narrowed"] as const) {
        expect(`${hints[step].speech} ${hints[step].caption}`, `${item.id} ${step}`).not.toMatch(saysNumber(item.target));
      }
      expect(`${hints.worked.speech} ${hints.worked.caption}`, item.id).toMatch(saysNumber(item.target));
    }
  });

  it("Firefly Count never rings as many spaces as there are fireflies: only the full top row, past five", () => {
    for (const item of items.filter((i) => i.variant === "scatter")) {
      const ring = tenFrameHints(item).narrowed.highlight;
      if (item.target > 5) expect(ring, item.id).toEqual({ kind: "pulse-cells", cells: [0, 1, 2, 3, 4] });
      else expect(ring, item.id).toBeUndefined();
    }
  });

  it("One More Banana rings the one space that changes; Hop On the Log rings the spaces the newcomers fill", () => {
    for (const item of items.filter((i) => i.variant === "fill_to")) {
      const prefill = item.prefill ?? 0;
      const cell = item.target > prefill ? prefill : prefill - 1;
      expect(tenFrameHints(item).narrowed.highlight, item.id).toEqual({ kind: "pulse-cells", cells: [cell] });
    }
    for (const item of items.filter((i) => i.variant === "join")) {
      const prefill = item.prefill ?? 0;
      const cells = Array.from({ length: item.target - prefill }, (_, k) => prefill + k);
      expect(tenFrameHints(item).narrowed.highlight, item.id).toEqual({ kind: "pulse-cells", cells });
    }
  });

  it("names the way to go only once the strategy rung has asked which way (One More Banana)", () => {
    const more: TenFrame = { id: "m", type: "ten_frame_build", variant: "fill_to", prefill: 4, target: 5, frames: 1, skills: ["s"], cpa: "concrete", promptAudio: "a" };
    const less: TenFrame = { ...more, id: "l", prefill: 6 };
    expect(tenFrameHints(more).strategy.speech).toBe(tenFrameHints(less).strategy.speech);
    expect(tenFrameHints(more).narrowed.speech).toMatch(/one more/);
    expect(tenFrameHints(less).narrowed.speech).toMatch(/one less/);
    expect(tenFrameHints(more).worked.caption).toBe("One more than 4 is 5. Now you try!");
    expect(tenFrameHints(less).worked.caption).toBe("One less than 6 is 5. Now you try!");
  });

  it("counts on from the frogs already there (Hop On the Log)", () => {
    const join: TenFrame = { id: "j", type: "ten_frame_build", variant: "join", prefill: 4, target: 7, frames: 1, skills: ["s"], cpa: "concrete", promptAudio: "a" };
    const hints = tenFrameHints(join);
    expect(hints.strategy.speech).toBe("Start at 4. Count on as you add each one.");
    expect(hints.worked.speech).toBe("Watch: 4 are there. I add 3 more. Count on: 5, 6, 7. Now you try.");
    expect(hints.worked.workedExample?.steps).toContain("Count on: 5, 6, 7.");
  });

  it("says each rung in words true on both boards, short, with no banned words", () => {
    for (const item of items) {
      const hints = tenFrameHints(item);
      for (const step of STEPS) {
        const texts = [hints[step].speech, hints[step].caption, ...(hints[step].workedExample?.steps ?? [])];
        for (const text of texts) {
          expect(text, `${item.id} ${step}`).not.toMatch(/banana|firefl|frog|jar|basket|\blog\b|\bdots?\b/i);
          for (const s of sentences(text)) expect(s.split(/\s+/).length, `${item.id} ${step}: ${s}`).toBeLessThanOrEqual(14);
          for (const w of BANNED_CHILD_WORDS) expect(text.toLowerCase(), text).not.toMatch(new RegExp(String.raw`\b${w}\b`));
        }
      }
    }
  });

  it("keeps the basket's own ladder unchanged", () => {
    const basket: TenFrame = { id: "b", type: "ten_frame_build", target: 7, frames: 1, skills: ["s"], cpa: "concrete", promptAudio: "a" };
    expect(tenFrameHints(basket).narrowed.speech).toBe("You need 7. Fill 7 spaces.");
    expect(tenFrameHints({ ...basket, variant: "chain", layout: "chain" })).toEqual(tenFrameHints(basket));
  });
});
