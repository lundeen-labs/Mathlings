/**
 * Tests for the curriculum's ten-frame kinds on the ten-frame scene (scenes/tenFrameScene.ts):
 * Firefly Count (`layout: "scatter"`), One More Banana (`fill_to`), Hop On the Log (`join`) and
 * Hop Off the Log (`separate`). They check the opening board each item's fields ask for, that the
 * remove moves send a piece to where it waits and stop counting it, and that every shipped item of
 * these kinds grades its key correct (and a neighbour wrong) at both scene tiers.
 */
import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types"; // Activity type for the ten-frame items
import { CONTENT } from "../content"; // the shipped content to test
import { gradeAnswer } from "../player/kernel"; // the answer grader
import { beginDrag, dragTo, endDrag, moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene"; // scene interaction helpers
import { buildTenFrameScene, homePhrase, pondBounds, pondSpot, removesPieces, scatterSpot } from "./tenFrameScene"; // scene builder and layout helpers under test
import { canvasSize } from "../manipulatives/layout"; // canvas size helper

type TenFrame = Extract<Activity, { type: "ten_frame_build" }>; // the ten-frame items

/** The shipped items of one ten-frame kind (by variant). */
function itemsOf(variant: string): TenFrame[] {
  return CONTENT.filter((a): a is TenFrame => a.type === "ten_frame_build" && a.variant === variant); // that kind's items
}

/** How many cells of a scene hold a piece right now. */
function full(scene: Scene): number {
  return scene.snaps.filter((s) => s.occupants.length > 0).length; // occupied cells
}

/** The pieces the child can move, in Tab order. */
function movable(scene: Scene) {
  return [...scene.entities.values()].filter((e) => e.draggable).sort((a, b) => a.tabIndexOrder - b.tabIndexOrder); // draggable pieces
}

/** Fill free pieces into open cells until `value` cells are full (taking pieces off first if over). Mutates the scene. */
function setTo(scene: Scene, value: number) {
  for (const e of movable(scene).reverse()) if (full(scene) > value && e.occupies !== null) tapEntity(scene, e.id); // take off, last in first
  for (const e of movable(scene)) { // then put free pieces into open cells
    if (full(scene) >= value) break; // enough
    if (e.occupies !== null) continue; // already on the frame
    const open = scene.snaps.find((s) => s.occupants.length < s.capacity); // first open cell
    if (open) moveEntityToSnap(scene, e.id, open.id); // in it goes
  }
}

const kinds = ["scatter", "fill_to", "join", "separate"] as const; // the four kinds under test

describe("every shipped item of the four kinds grades its key correct and a neighbour wrong", () => { // every item grades its key right and a neighbour wrong
  for (const kind of kinds) { // for each kind
    for (const tier of ["concrete", "pictorial"] as const) { // at each scene tier
      it(`${kind} @ ${tier}`, () => { // one test per kind and tier
        const items = itemsOf(kind); // the kind's items
        expect(items.length).toBeGreaterThan(0); // the generator ships some
        for (const a of items) { // check each shipped item
          const right = buildTenFrameScene(a, tier); // a fresh board for the key
          setTo(right, a.target); // play it to the key
          expect(full(right), a.id).toBe(a.target); // the board reached it
          expect(gradeAnswer(a, right.deriveAnswer(right)).correct, a.id).toBe(true); // and it grades correct
          const wrong = buildTenFrameScene(a, tier); // a fresh board for the miss
          setTo(wrong, a.target - 1); // one short
          expect(gradeAnswer(a, wrong.deriveAnswer(wrong)).correct, a.id).toBe(false); // grades wrong
        }
      });
    }
  }
});

describe("Firefly Count (scatter)", () => { // the scatter kind
  const a = itemsOf("scatter").find((x) => x.target === 7)!; // seven fireflies

  it("opens with exactly `target` fireflies off the jar and no tray", () => { // opens with the target count of fireflies, none in the jar
    const s = buildTenFrameScene(a, "concrete"); // the board
    const pieces = movable(s); // the fireflies
    expect(pieces).toHaveLength(7); // the set to count, and no more
    expect(pieces.every((e) => e.occupies === null)).toBe(true); // none in the jar yet
    expect(full(s)).toBe(0); // the jar is empty
  });

  it("scatters them below the jar, every pair at least 56 scene px apart (a press each)", () => { // fireflies scatter below the jar, spaced apart
    const { height } = canvasSize(1); // the jar's bottom
    const spots = Array.from({ length: 10 }, (_, i) => scatterSpot(i)); // the largest set
    for (const p of spots) expect(p.y).toBeGreaterThan(height); // all in the meadow
    for (let i = 0; i < spots.length; i++) { // compare each pair of spots
      for (let j = i + 1; j < spots.length; j++) { // with every later spot
        const d = Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y); // centre to centre
        expect(d, `${i}-${j}`).toBeGreaterThanOrEqual(56); // never crowded
      }
    }
    expect(new Set(spots.map((p) => Math.round(p.y))).size).toBeGreaterThan(2); // not one tidy row: scattered
  });

  it("a firefly taken out of the jar flies back to its own spot and stops counting", () => { // a firefly tapped out returns to its own spot
    const s = buildTenFrameScene(a, "concrete"); // the board
    const f = movable(s)[2]; // the third firefly
    const spot = { ...f.pos }; // where it started
    tapEntity(s, f.id); // tap: into the jar
    expect(full(s)).toBe(1); // counted
    tapEntity(s, f.id); // tap again: out of the jar
    expect(full(s)).toBe(0); // no longer counted
    expect(f.pos).toEqual(spot); // back on its spot
    expect(homePhrase(a)).toBe("back in the meadow"); // what the live region says
  });
});

describe("One More Banana (fill_to)", () => { // the fill_to kind
  const more = itemsOf("fill_to").find((x) => x.start === 4 && x.target === 5)!; // 4 → 5
  const less = itemsOf("fill_to").find((x) => x.start === 4 && x.target === 3)!; // 4 → 3

  it("opens with `start` bananas in the basket that can come out, and the rest in the tray", () => { // opens with start pieces in, rest in the tray
    const s = buildTenFrameScene(more, "concrete"); // the board
    expect(full(s)).toBe(4); // four already in
    const inBasket = movable(s).filter((e) => e.occupies !== null); // the four
    expect(inBasket).toHaveLength(4); // movable, not locked
    expect(movable(s).filter((e) => e.occupies === null)).toHaveLength(6); // one per empty cell waits in the tray
  });

  it("a banana taken out goes back to an empty tray spot and stops counting", () => { // a banana taken out returns to a free tray spot
    const s = buildTenFrameScene(less, "concrete"); // the board
    const b = movable(s).find((e) => e.occupies === "cell-3")!; // the last banana in
    tapEntity(s, b.id); // take it out
    expect(full(s)).toBe(3); // one less
    expect(b.occupies).toBeNull(); // off the frame
    const others = movable(s).filter((e) => e.id !== b.id); // every other banana
    expect(others.some((e) => e.pos.x === b.pos.x && e.pos.y === b.pos.y)).toBe(false); // its tray spot was free
    expect(gradeAnswer(less, s.deriveAnswer(s)).correct).toBe(true); // 4 take one is 3
    expect(removesPieces(less)).toBe(true); // a removing item
    expect(removesPieces(more)).toBe(false); // an adding item
  });

  it("a banana dragged out and dropped off the basket also goes back to the tray", () => { // a banana dragged off the basket returns to the tray
    const s = buildTenFrameScene(less, "pictorial"); // the dots tier
    const b = movable(s).find((e) => e.occupies === "cell-0")!; // a banana in the basket
    beginDrag(s, b.id); // pick it up
    dragTo(s, b.id, { x: 600, y: 600 }); // far from every cell
    endDrag(s, b.id); // let go
    expect(b.occupies).toBeNull(); // not in a cell
    expect(b.pos).toEqual({ x: b.data!._originX, y: b.data!._originY }); // at its tray spot
    expect(full(s)).toBe(3); // counted out
  });
});

describe("Hop On the Log (join)", () => { // the join kind
  const a = itemsOf("join").find((x) => x.start === 4 && x.target === 7)!; // 4 + 3

  it("opens with `start` locked frogs on the log and one frog on the bank per empty spot", () => { // opens with locked frogs on the log, rest on the bank
    const s = buildTenFrameScene(a, "concrete"); // the board
    expect(full(s)).toBe(4); // four on the log
    const locked = [...s.entities.values()].filter((e) => !e.draggable); // the frogs that stay
    expect(locked).toHaveLength(4); // all four
    expect(locked.every((e) => e.data?.locked === 1 && e.occupies !== null)).toBe(true); // locked in their spots
    expect(movable(s)).toHaveLength(6); // six wait on the bank
  });

  it("a tap never moves a frog that was already on the log; the log counts it", () => { // a tap never moves a locked frog
    const s = buildTenFrameScene(a, "concrete"); // the board
    tapEntity(s, "prefill-0"); // try to move a locked frog
    expect(full(s)).toBe(4); // it stayed
    for (const f of movable(s).slice(0, 3)) tapEntity(s, f.id); // three hop on
    expect(s.deriveAnswer(s)).toEqual({ kind: "count", value: 7 }); // the whole log
    expect(homePhrase(a)).toBe("back on the bank"); // what the live region says
  });
});

describe("Hop Off the Log (separate)", () => { // the separate kind
  const a = itemsOf("separate").find((x) => x.start === 7 && x.target === 5)!; // 7 − 2

  it("opens with `start` movable frogs on the log and none waiting anywhere else", () => { // opens with all frogs movable on the log
    const s = buildTenFrameScene(a, "concrete"); // the board
    expect(full(s)).toBe(7); // seven on the log
    expect(movable(s)).toHaveLength(7); // all can hop off, and there are no more
    expect(movable(s).every((e) => e.occupies !== null)).toBe(true); // all start on the log
  });

  it("a frog tapped off lands on its own lily pad in the pond and stops counting", () => { // a tapped-off frog lands on its own pad in the pond
    const s = buildTenFrameScene(a, "concrete"); // the board
    const pond = pondBounds(); // the water
    const off = movable(s).slice(-2); // the last two in
    for (const f of off) tapEntity(s, f.id); // they hop off
    expect(full(s)).toBe(5); // five are left
    for (const f of off) { // check each frog that hopped off
      expect(f.occupies).toBeNull(); // off the log
      expect(f.pos.x).toBeGreaterThan(pond.x); // inside the pond, across
      expect(f.pos.x).toBeLessThan(pond.x + pond.w); // and inside the pond on the right side
      expect(f.pos.y).toBeGreaterThan(pond.y); // and down
      expect(f.pos.y).toBeLessThan(pond.y + pond.h); // and inside the pond at the bottom
    }
    expect(off[0].pos).not.toEqual(off[1].pos); // each on its own pad
    expect(off[1].pos).toEqual(pondSpot(0)); // the last frog in lands on the first pad (top row, left)
    expect(off[0].pos).toEqual(pondSpot(1)); // the one before it on the next pad
    expect(gradeAnswer(a, s.deriveAnswer(s)).correct).toBe(true); // 7 take away 2 leaves 5
    expect(homePhrase(a)).toBe("in the pond"); // what the live region says
  });

  it("a frog in the pond can hop back onto the first open spot of the log", () => { // a pond frog hops back onto the first open log spot
    const s = buildTenFrameScene(a, "pictorial"); // the dots tier
    const f = movable(s)[6]; // the frog in spot 7
    tapEntity(s, f.id); // off
    tapEntity(s, f.id); // back on
    expect(f.occupies).toBe("cell-6"); // the first open spot
    expect(full(s)).toBe(7); // all seven again
  });

  it("the pond's pads are spaced for a press each and sit below the log", () => { // pond pads are spaced apart and below the log
    const { height } = canvasSize(1); // the log's bottom
    const pads = Array.from({ length: 10 }, (_, i) => pondSpot(i)); // every pad
    for (const p of pads) expect(p.y).toBeGreaterThan(height); // below the log
    for (let i = 0; i < pads.length; i++) { // compare each pair of pads
      for (let j = i + 1; j < pads.length; j++) { // with every later pad
        expect(Math.hypot(pads[i].x - pads[j].x, pads[i].y - pads[j].y)).toBeGreaterThanOrEqual(56); // never crowded
      }
    }
  });
});
