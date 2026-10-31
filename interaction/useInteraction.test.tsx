import { describe, it, expect, vi } from "vitest";
import { StrictMode } from "react";
import { renderHook, act } from "@testing-library/react";
import { useInteraction } from "./useInteraction";
import { createScene, type Entity, type Scene, type SnapTarget } from "./scene";
import type { PointerSample } from "./pointer";
import type { Answer } from "../player/kernel";

const entity = (over: Partial<Entity> = {}): Entity => ({
  id: "e1",
  kind: "unit",
  pos: { x: 0, y: 0 },
  shape: { type: "circle", r: 20 },
  draggable: true,
  occupies: null,
  a11yLabel: "counter one",
  tabIndexOrder: 0,
  ...over,
});

const snap = (over: Partial<SnapTarget> = {}): SnapTarget => ({
  id: "s1",
  pos: { x: 100, y: 0 },
  radius: 30,
  capacity: 1,
  occupants: [],
  accepts: ["unit"],
  a11yLabel: "cell 1",
  ...over,
});

/** Build a fresh scene whose deriveAnswer reports how many entities are placed. */
function makeScene(): Scene {
  const deriveAnswer = (s: Scene): Answer => ({
    kind: "count",
    value: [...s.entities.values()].filter((e) => e.occupies !== null).length,
  });
  return createScene({
    entities: new Map([[entity().id, entity()]]),
    snaps: [snap()],
    allowPan: false,
    deriveAnswer,
  });
}

const sample = (over: Partial<PointerSample>): PointerSample => ({
  pointerId: 1,
  phase: "down",
  pos: { x: 0, y: 0 },
  pressure: 1,
  pointerType: "touch",
  timeStamp: 0,
  ...over,
});

describe("useInteraction — scene lifecycle", () => {
  it("builds the scene exactly once across re-renders", () => {
    const build = vi.fn(makeScene);
    const onAnswer = vi.fn();
    const { rerender } = renderHook(() =>
      useInteraction(build, onAnswer, { reducedMotion: true }),
    );
    rerender();
    rerender();
    expect(build).toHaveBeenCalledTimes(1);
  });

  it("builds the scene exactly once under StrictMode double-mount", () => {
    const build = vi.fn(makeScene);
    const onAnswer = vi.fn();
    renderHook(() => useInteraction(build, onAnswer, { reducedMotion: true }), {
      wrapper: StrictMode,
    });
    expect(build).toHaveBeenCalledTimes(1);
  });

  it("returns a stable scene reference across re-renders", () => {
    const onAnswer = vi.fn();
    const { result, rerender } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    const first = result.current.scene;
    rerender();
    expect(result.current.scene).toBe(first);
  });
});

describe("useInteraction — version subscription", () => {
  it("re-renders with a bumped version after a scene mutation", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    const before = result.current.version;
    act(() => {
      result.current.domProps.onMoveToSnap("e1", "s1");
    });
    expect(result.current.version).toBeGreaterThan(before);
  });
});

describe("useInteraction — pointer → scene behaviors", () => {
  it("a tap pointer sequence over a free entity tap-places it into the first open snap", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    const before = result.current.version;
    act(() => {
      result.current.pointerHandlers.onPointerDown(sample({ phase: "down", pos: { x: 0, y: 0 }, timeStamp: 0 }));
      result.current.pointerHandlers.onPointerUp(sample({ phase: "up", pos: { x: 0, y: 0 }, timeStamp: 50 }));
    });
    // Tap-to-place: one tap = one piece placed in the first open accepting snap.
    expect(result.current.version).toBeGreaterThan(before);
    expect(result.current.scene.entities.get("e1")!.occupies).toBe("s1");
  });

  it("a drag sequence past slop, released over a snap, lands the entity in the snap", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    act(() => {
      result.current.pointerHandlers.onPointerDown(sample({ phase: "down", pos: { x: 0, y: 0 }, timeStamp: 0 }));
      result.current.pointerHandlers.onPointerMove(sample({ phase: "move", pos: { x: 50, y: 0 }, timeStamp: 16 }));
      result.current.pointerHandlers.onPointerMove(sample({ phase: "move", pos: { x: 100, y: 0 }, timeStamp: 32 }));
      result.current.pointerHandlers.onPointerUp(sample({ phase: "up", pos: { x: 100, y: 0 }, timeStamp: 48 }));
    });
    const e = result.current.scene.entities.get("e1")!;
    expect(e.occupies).toBe("s1");
  });

  it("commit() derives the answer from the scene and calls onAnswer", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    // place the entity via keyboard path, then commit.
    act(() => {
      result.current.domProps.onMoveToSnap("e1", "s1");
    });
    act(() => {
      result.current.commit();
    });
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 1 });
  });

  it("a drag released OUTSIDE any snap reverts the entity to home (free)", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    act(() => {
      result.current.pointerHandlers.onPointerDown(sample({ phase: "down", pos: { x: 0, y: 0 }, timeStamp: 0 }));
      result.current.pointerHandlers.onPointerMove(sample({ phase: "move", pos: { x: 50, y: 0 }, timeStamp: 16 }));
      result.current.pointerHandlers.onPointerMove(sample({ phase: "move", pos: { x: 400, y: 400 }, timeStamp: 32 }));
      result.current.pointerHandlers.onPointerUp(sample({ phase: "up", pos: { x: 400, y: 400 }, timeStamp: 48 }));
    });
    const e = result.current.scene.entities.get("e1")!;
    expect(e.occupies).toBeNull();
    expect(e.pos).toEqual({ x: 0, y: 0 }); // reverted to home
  });

  it("pointer cancel mid-drag reverts the entity to home", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    act(() => {
      result.current.pointerHandlers.onPointerDown(sample({ phase: "down", pos: { x: 0, y: 0 }, timeStamp: 0 }));
      result.current.pointerHandlers.onPointerMove(sample({ phase: "move", pos: { x: 50, y: 0 }, timeStamp: 16 }));
      result.current.pointerHandlers.onPointerCancel(sample({ phase: "cancel", pos: { x: 50, y: 0 }, timeStamp: 32 }));
    });
    const e = result.current.scene.entities.get("e1")!;
    expect(e.occupies).toBeNull();
    expect(e.pos).toEqual({ x: 0, y: 0 });
  });

  it("exposes domProps + pixiProps carrying the same scene + version", () => {
    const onAnswer = vi.fn();
    const { result } = renderHook(() =>
      useInteraction(makeScene, onAnswer, { reducedMotion: true }),
    );
    expect(result.current.domProps.scene).toBe(result.current.scene);
    expect(result.current.pixiProps.scene).toBe(result.current.scene);
    expect(result.current.domProps.version).toBe(result.current.version);
    expect(result.current.pixiProps.version).toBe(result.current.version);
    expect(result.current.domProps.reducedMotion).toBe(true);
  });
});
