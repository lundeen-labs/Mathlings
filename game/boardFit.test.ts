import { afterEach, describe, expect, it, vi } from "vitest";
import { boardKeepsClear, boardReach, slotWidth } from "./boardFit";

/** A rectangle as getBoundingClientRect returns it. */
function rect(x: number, y: number, w: number, h: number): DOMRect {
  return { x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) } as DOMRect;
}

/** Give an element a drawn box. */
function place(el: Element, r: DOMRect): void {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue(r);
}

/** Give an element scroll and client sizes (what a frame's overflow is read from). */
function sizes(el: HTMLElement, scroll: [number, number], client: [number, number]): void {
  Object.defineProperty(el, "scrollWidth", { configurable: true, value: scroll[0] });
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: scroll[1] });
  Object.defineProperty(el, "clientWidth", { configurable: true, value: client[0] });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: client[1] });
}

/** A piece button the way the Stage draws it: its name, and where it is read in its mirror text. */
function piece(id: string, name: string, where: "free" | "placed"): HTMLButtonElement {
  const el = document.createElement("button");
  el.setAttribute("data-testid", "entity-node");
  el.setAttribute("data-entity-id", id);
  el.setAttribute("aria-label", name);
  el.textContent = `${name}, ${where}`;
  return el;
}

const realElementFromPoint = document.elementFromPoint;

/** Hit testing by a map from a target's centre to what a press there lands on. */
function hits(at: (x: number, y: number) => Element | null): void {
  document.elementFromPoint = vi.fn(at) as typeof document.elementFromPoint;
}

afterEach(() => {
  document.elementFromPoint = realElementFromPoint;
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("boardFit: whether a board can give up room beside it (Wave 1b F7, E19 b)", () => {
  it("slotWidth reads how large the board is drawn from its first drop slot, null with none drawn", () => {
    const box = document.createElement("div");
    expect(slotWidth(box)).toBeNull(); // no slot
    const slot = document.createElement("div");
    slot.setAttribute("data-testid", "snap-cell-0");
    box.append(slot);
    expect(slotWidth(box)).toBeNull(); // not laid out
    place(slot, rect(10, 10, 42, 42));
    expect(slotWidth(box)).toBe(42);
  });

  it("boardReach names what a press at its centre does not reach, by the phone gate's rule", () => {
    const box = document.createElement("div");
    const outside = document.createElement("button"); // the floating sound button
    document.body.append(box, outside);
    const done = document.createElement("button");
    done.setAttribute("data-testid", "done");
    const nut3 = piece("nut-3", "nut 3", "free");
    const nut4 = piece("nut-4", "nut 4", "free");
    const placed = piece("nut-5", "nut 5", "placed");
    const neighbour = piece("nut-6", "nut 6", "placed");
    const slot = document.createElement("div");
    slot.setAttribute("data-testid", "snap-cell-0");
    box.append(done, nut3, nut4, placed, neighbour, slot);
    place(done, rect(0, 0, 100, 50)); // centre (50, 25)
    place(nut3, rect(200, 0, 56, 56)); // centre (228, 28)
    place(nut4, rect(210, 0, 56, 56)); // centre (238, 28)
    place(placed, rect(300, 0, 56, 56)); // centre (328, 28)
    place(neighbour, rect(310, 0, 56, 56));
    place(slot, rect(400, 0, 40, 40)); // centre (420, 20)
    hits((x) => (x === 50 ? outside : x === 228 || x === 238 ? nut4 : x === 328 || x === 338 ? neighbour : x === 420 ? nut3 : null));
    sizes(box, [500, 100], [500, 100]);
    const reach = boardReach(box);
    // Done is under the sound button; a free nut under another free nut is as good as it; a placed nut under its
    // neighbour is not; a slot under a piece of the board is reached.
    expect([...reach.covered].sort()).toEqual(["done", "nut-5"]);
    expect(reach.overflow).toBe(0);
  });

  it("boardReach reads how far the frame overflows, the larger of across and down", () => {
    const box = document.createElement("div");
    const frame = document.createElement("div");
    sizes(frame, [600, 290], [568, 284]);
    expect(boardReach(box, frame).overflow).toBe(32);
    sizes(frame, [568, 284], [568, 284]);
    expect(boardReach(box, frame).overflow).toBe(0);
  });

  it("boardKeepsClear passes a board no harder to play than before, and fails each new problem", () => {
    const box = document.createElement("div");
    document.body.append(box);
    const frame = document.createElement("div");
    const done = document.createElement("button");
    done.setAttribute("data-testid", "done");
    box.append(done);
    place(done, rect(0, 0, 100, 50));
    sizes(frame, [568, 284], [568, 284]);
    hits(() => done);
    expect(boardKeepsClear(box, frame)).toBe(true); // everything reached, nothing cut off
    // Done newly under something outside the board: fails; already under it before: passes.
    const sound = document.createElement("button");
    document.body.append(sound);
    hits(() => sound);
    expect(boardKeepsClear(box, frame)).toBe(false);
    expect(boardKeepsClear(box, frame, 1, { covered: new Set(["done"]), overflow: 0 })).toBe(true);
    // Cut off: past the 2 px allowance when the board fitted, or further than it was.
    hits(() => done);
    sizes(frame, [600, 284], [568, 284]);
    expect(boardKeepsClear(box, frame)).toBe(false);
    expect(boardKeepsClear(box, frame, 1, { covered: new Set(), overflow: 32 })).toBe(true);
    expect(boardKeepsClear(box, frame, 1, { covered: new Set(), overflow: 20 })).toBe(false);
    sizes(frame, [570, 284], [568, 284]);
    expect(boardKeepsClear(box, frame)).toBe(true); // 2 px is the frame's allowance
  });

  it("boardKeepsClear fails a board drawn smaller when a free piece newly sits under a finger's width from its neighbours", () => {
    const box = document.createElement("div");
    document.body.append(box);
    const a = piece("w-0", "weight 0", "free");
    const b = piece("w-1", "weight 1", "free");
    box.append(a, b);
    place(a, rect(0, 0, 56, 56));
    place(b, rect(20, 0, 56, 56)); // centres 20 px apart now
    hits((x) => (x === 28 ? a : b));
    sizes(box, [100, 100], [100, 100]);
    expect(boardKeepsClear(box, box, 0.75)).toBe(false); // 20 / 0.75 = 26.7: they were a finger apart before
    expect(boardKeepsClear(box, box, 0.9)).toBe(true); // 20 / 0.9 = 22.2: already too close before
    expect(boardKeepsClear(box, box, 1)).toBe(true); // not drawn smaller: nothing to compare
  });

  it("boardKeepsClear holds placed pieces to a finger's width too: a frame of coconuts packed tighter keeps its room", () => {
    // Coconut Spill at 640 x 320 (review of F7): the column drew its frame smaller, and two coconuts placed in it
    // came under 24 px of each other, though no free piece did.
    const box = document.createElement("div");
    document.body.append(box);
    const left = piece("coconut-1", "coconut 1", "placed");
    const right = piece("coconut-2", "coconut 2", "placed");
    const tray = piece("coconut-3", "coconut 3", "free");
    box.append(left, right, tray);
    place(left, rect(0, 0, 40, 40));
    place(right, rect(20, 0, 40, 40)); // placed centres 20 px apart now
    place(tray, rect(200, 0, 40, 40)); // the free one far from both
    hits((x) => (x === 20 ? left : x === 220 ? tray : right)); // every press lands on the piece it was meant for
    sizes(box, [300, 100], [300, 100]);
    expect(boardKeepsClear(box, box, 0.8)).toBe(false); // 20 / 0.8 = 25: a finger apart before the column
    expect(boardKeepsClear(box, box, 0.9)).toBe(true); // 20 / 0.9 = 22.2: as close before
    place(right, rect(30, 0, 40, 40)); // 30 px apart: still a finger's width
    expect(boardKeepsClear(box, box, 0.8)).toBe(true);
  });

  it("a page without layout (no sizes, no hit testing) reaches everything and fits", () => {
    const box = document.createElement("div");
    box.append(piece("nut-1", "nut 1", "free"), document.createElement("button"));
    document.elementFromPoint = undefined as unknown as typeof document.elementFromPoint;
    expect(boardReach(box)).toEqual({ covered: new Set(), overflow: 0 });
    expect(boardKeepsClear(box, box, 0.5)).toBe(true);
  });
});
