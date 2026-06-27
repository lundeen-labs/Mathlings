import { describe, it, expect } from "vitest";
import {
  createArena,
  DEFAULT_THRESHOLDS,
  type HitResult,
  type PointerSample,
} from "./arena";

const draggable = (id: string): HitResult => ({ entityId: id, draggable: true });
const empty: HitResult = { entityId: null, draggable: false };

const sample = (over: Partial<PointerSample> = {}): PointerSample => ({
  pointerId: 1,
  phase: "down",
  pos: { x: 0, y: 0 },
  pressure: 1,
  pointerType: "touch",
  timeStamp: 0,
  ...over,
});

describe("gesture arena", () => {
  it("down on a draggable entity is undecided (returns null)", () => {
    const arena = createArena();
    expect(arena.resolve(sample({ phase: "down" }), draggable("tile-7"))).toBeNull();
  });

  it("down + tiny move + up resolves a tap with the entity id", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 } }), draggable("tile-7"));
    expect(
      arena.resolve(sample({ phase: "move", pos: { x: 2, y: 0 } }), draggable("tile-7")),
    ).toBeNull();
    const r = arena.resolve(sample({ phase: "up", pos: { x: 2, y: 0 } }), null);
    expect(r).toEqual({ kind: "tap", pointerId: 1, entityId: "tile-7" });
  });

  it("move past the drag slop resolves a drag and stays resolved-drag", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 } }), draggable("tile-7"));
    const first = arena.resolve(
      sample({ phase: "move", pos: { x: DEFAULT_THRESHOLDS.dragSlop, y: 0 } }),
      draggable("tile-7"),
    );
    expect(first).toEqual({ kind: "drag", pointerId: 1, entityId: "tile-7" });
    // already resolved => further moves do not re-resolve
    const second = arena.resolve(sample({ phase: "move", pos: { x: 40, y: 0 } }), draggable("tile-7"));
    expect(second).toBeNull();
    // and up on a resolved drag does not produce a tap
    const up = arena.resolve(sample({ phase: "up", pos: { x: 40, y: 0 } }), null);
    expect(up).toBeNull();
  });

  it("tap boundary: travel just UNDER slop on up is a tap", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 } }), draggable("e"));
    arena.resolve(
      sample({ phase: "move", pos: { x: DEFAULT_THRESHOLDS.dragSlop - 0.01, y: 0 } }),
      draggable("e"),
    );
    const r = arena.resolve(
      sample({ phase: "up", pos: { x: DEFAULT_THRESHOLDS.dragSlop - 0.01, y: 0 } }),
      null,
    );
    expect(r).toEqual({ kind: "tap", pointerId: 1, entityId: "e" });
  });

  it("drag boundary: travel exactly AT slop on move is a drag", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 } }), draggable("e"));
    const r = arena.resolve(
      sample({ phase: "move", pos: { x: DEFAULT_THRESHOLDS.dragSlop, y: 0 } }),
      draggable("e"),
    );
    expect(r).toEqual({ kind: "drag", pointerId: 1, entityId: "e" });
  });

  it("a second down on empty space while another pointer is down resolves a pan", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pointerId: 1, pos: { x: 0, y: 0 } }), draggable("tile"));
    const r = arena.resolve(
      sample({ phase: "down", pointerId: 2, pos: { x: 200, y: 200 } }),
      empty,
    );
    expect(r).toEqual({ kind: "pan", pointerId: 2, entityId: null });
  });

  it("a lone down on empty space (no other pointer) does not pan", () => {
    const arena = createArena();
    const r = arena.resolve(sample({ phase: "down", pointerId: 1, pos: { x: 0, y: 0 } }), empty);
    expect(r).toBeNull();
  });

  it("cancel clears the pointer's arena state and returns null", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 } }), draggable("e"));
    expect(arena.resolve(sample({ phase: "cancel", pos: { x: 0, y: 0 } }), null)).toBeNull();
    // after cancel, an up no longer produces a tap (state was cleared)
    expect(arena.resolve(sample({ phase: "up", pos: { x: 0, y: 0 } }), null)).toBeNull();
  });

  it("up beyond the tap timeout does not resolve a tap", () => {
    const arena = createArena();
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 }, timeStamp: 0 }), draggable("e"));
    const r = arena.resolve(
      sample({ phase: "up", pos: { x: 0, y: 0 }, timeStamp: DEFAULT_THRESHOLDS.tapTimeout + 1 }),
      null,
    );
    expect(r).toBeNull();
  });

  it("accepts custom thresholds (partial override)", () => {
    const arena = createArena({ dragSlop: 2 });
    arena.resolve(sample({ phase: "down", pos: { x: 0, y: 0 } }), draggable("e"));
    const r = arena.resolve(sample({ phase: "move", pos: { x: 2, y: 0 } }), draggable("e"));
    expect(r).toEqual({ kind: "drag", pointerId: 1, entityId: "e" });
  });
});
