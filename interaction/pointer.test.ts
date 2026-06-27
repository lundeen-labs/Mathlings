import { describe, it, expect } from "vitest";
import {
  createPointerStore,
  reducePointer,
  type PointerSample,
  type PointerStore,
} from "./pointer";

const sample = (over: Partial<PointerSample> = {}): PointerSample => ({
  pointerId: 1,
  phase: "down",
  pos: { x: 0, y: 0 },
  pressure: 1,
  pointerType: "touch",
  timeStamp: 0,
  ...over,
});

describe("pointer state machine", () => {
  it("down creates a track at travel 0", () => {
    const store = reducePointer(createPointerStore(), sample({ pos: { x: 3, y: 4 } }));
    const t = store.tracks.get(1);
    expect(t).toBeDefined();
    expect(t!.start).toEqual({ x: 3, y: 4 });
    expect(t!.current).toEqual({ x: 3, y: 4 });
    expect(t!.travel).toBe(0);
    expect(t!.pointerType).toBe("touch");
  });

  it("move updates current and travel (distance from start)", () => {
    let store: PointerStore = createPointerStore();
    store = reducePointer(store, sample({ phase: "down", pos: { x: 0, y: 0 } }));
    store = reducePointer(store, sample({ phase: "move", pos: { x: 3, y: 4 } }));
    const t = store.tracks.get(1)!;
    expect(t.current).toEqual({ x: 3, y: 4 });
    expect(t.travel).toBe(5);
  });

  it("travel is the cumulative MAX distance from start (there-and-back keeps the max)", () => {
    let store: PointerStore = createPointerStore();
    store = reducePointer(store, sample({ phase: "down", pos: { x: 0, y: 0 } }));
    store = reducePointer(store, sample({ phase: "move", pos: { x: 10, y: 0 } })); // travel 10
    store = reducePointer(store, sample({ phase: "move", pos: { x: 1, y: 0 } })); // back near start
    const t = store.tracks.get(1)!;
    expect(t.current).toEqual({ x: 1, y: 0 });
    expect(t.travel).toBe(10); // max retained, not the current distance of 1
  });

  it("up removes the track", () => {
    let store: PointerStore = createPointerStore();
    store = reducePointer(store, sample({ phase: "down" }));
    store = reducePointer(store, sample({ phase: "up" }));
    expect(store.tracks.has(1)).toBe(false);
  });

  it("cancel removes the track", () => {
    let store: PointerStore = createPointerStore();
    store = reducePointer(store, sample({ phase: "down" }));
    store = reducePointer(store, sample({ phase: "cancel" }));
    expect(store.tracks.has(1)).toBe(false);
  });

  it("move on an unknown pointerId is a safe no-op", () => {
    const store = reducePointer(createPointerStore(), sample({ phase: "move", pointerId: 99 }));
    expect(store.tracks.size).toBe(0);
  });

  it("up on an unknown pointerId is a safe no-op", () => {
    const store = reducePointer(createPointerStore(), sample({ phase: "up", pointerId: 99 }));
    expect(store.tracks.size).toBe(0);
  });

  it("tracks multiple independent pointers", () => {
    let store: PointerStore = createPointerStore();
    store = reducePointer(store, sample({ phase: "down", pointerId: 1, pos: { x: 0, y: 0 } }));
    store = reducePointer(store, sample({ phase: "down", pointerId: 2, pos: { x: 100, y: 0 } }));
    store = reducePointer(store, sample({ phase: "move", pointerId: 2, pos: { x: 105, y: 0 } }));
    expect(store.tracks.get(1)!.travel).toBe(0);
    expect(store.tracks.get(2)!.travel).toBe(5);
  });
});
