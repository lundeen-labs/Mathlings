import { describe, it, expect } from "vitest";
import { tenFrameHints } from "./tenFrame";
import { hintsFor } from "../hintLibrary";
import { CONTENT } from "../index";
import { kindKey } from "../../core/kind";
import type { ActivityOf, HintStep } from "../../core/types";
import { BANNED_CHILD_WORDS } from "../../story/terms";
import { range } from "./shared";
import { buildTenFrameScene, solveTo } from "../../scenes/tenFrameScene";
import { moveEntityToSnap, tapEntity, type Scene } from "../../interaction/scene";
import { gradeAnswer } from "../../player/kernel";

type TenFrame = ActivityOf<"ten_frame_build">;

/** Move every piece the child placed into the last empty spaces instead, so the board is out of order. */
function moveToLastSpaces(scene: Scene): void {
  const placed = [...scene.entities.values()].filter((e) => e.draggable && e.occupies !== null);
  for (const piece of placed) tapEntity(scene, piece.id);
  for (const piece of placed) {
    const last = [...scene.snaps].reverse().find((s) => s.occupants.length === 0);
    if (last !== undefined) moveEntityToSnap(scene, piece.id, last.id);
  }
}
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

  it("One More Banana and Hop On the Log ring every space the answer fills, from the first", () => {
    for (const item of items.filter((i) => i.variant === "fill_to" || i.variant === "join")) {
      const cells = Array.from({ length: item.target }, (_, k) => k);
      expect(tenFrameHints(item).narrowed.highlight, item.id).toEqual({ kind: "pulse-cells", cells });
    }
  });

  it("following the narrowed rung from any board a miss can leave ends on the answer", () => {
    // The board is never reset after a miss, so the rung must be true whatever the board holds: fill
    // the glowing spaces, empty the rest (a locked frog never moves), and the board grades correct.
    for (const item of items.filter((i) => i.variant === "fill_to" || i.variant === "join")) {
      const ring = tenFrameHints(item).narrowed.highlight;
      if (ring?.kind !== "pulse-cells") throw new Error(`${item.id}: no ringed spaces`);
      const lit = new Set(ring.cells);
      const cells = buildTenFrameScene(item, "concrete").snaps.length;
      for (const start of range(0, cells + 1)) {
        for (const shuffled of [false, true]) {
          const scene = buildTenFrameScene(item, "concrete");
          solveTo(scene, item, start);
          if (shuffled) moveToLastSpaces(scene); // the pieces need not sit in reading order
          for (const [i, snap] of scene.snaps.entries()) {
            const piece = snap.occupants[0] === undefined ? undefined : scene.entities.get(snap.occupants[0]);
            if (!lit.has(i) && piece !== undefined) {
              expect(piece.draggable, `${item.id} from ${start}: a locked piece sits outside the ring`).toBe(true);
              tapEntity(scene, piece.id);
            }
          }
          for (const [i, snap] of scene.snaps.entries()) {
            if (!lit.has(i) || snap.occupants.length > 0) continue;
            const free = [...scene.entities.values()].find((e) => e.draggable && e.occupies === null);
            if (free === undefined) throw new Error(`${item.id} from ${start}: no piece left for cell ${i}`);
            moveEntityToSnap(scene, free.id, snap.id);
          }
          expect(gradeAnswer(item, scene.deriveAnswer(scene)).correct, `${item.id} from ${start}${shuffled ? ", shuffled" : ""}`).toBe(true);
        }
      }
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

  it("keeps every caption on screen to 10 words, the narrowed rungs included", () => {
    for (const item of items) {
      const hints = tenFrameHints(item);
      for (const step of STEPS) expect(hints[step].caption.split(/\s+/).length, `${item.id} ${step}: ${hints[step].caption}`).toBeLessThanOrEqual(10);
    }
  });

  it("keeps the basket's own ladder unchanged", () => {
    const basket: TenFrame = { id: "b", type: "ten_frame_build", target: 7, frames: 1, skills: ["s"], cpa: "concrete", promptAudio: "a" };
    expect(tenFrameHints(basket).narrowed.speech).toBe("You need 7. Fill 7 spaces.");
    expect(tenFrameHints({ ...basket, variant: "chain", layout: "chain" })).toEqual(tenFrameHints(basket));
  });
});
