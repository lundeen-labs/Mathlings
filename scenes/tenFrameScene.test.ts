import { describe, it, expect } from "vitest";
import { buildTenFrameScene } from "./tenFrameScene";
import { moveEntityToSnap } from "../interaction/scene";
import type { Activity } from "../core/types";

function makeActivity(target: number, frames: 1 | 2): Activity {
  return {
    id: "tf",
    type: "ten_frame_build",
    target,
    frames,
    skills: ["number_sense.count"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("buildTenFrameScene", () => {
  it("builds frames*10 cell snap targets, each cap 1 accepting counters", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    expect(scene.snaps).toHaveLength(10);
    for (const snap of scene.snaps) {
      expect(snap.capacity).toBe(1);
      expect(snap.accepts).toEqual(["counter"]);
      expect(snap.occupants).toEqual([]);
    }
  });

  it("frames:2 builds 20 cells", () => {
    const scene = buildTenFrameScene(makeActivity(13, 2), "concrete");
    expect(scene.snaps).toHaveLength(20);
  });

  it("each cell snap carries a clear a11yLabel naming its index", () => {
    const scene = buildTenFrameScene(makeActivity(5, 1), "concrete");
    expect(scene.snaps[0].a11yLabel).toMatch(/cell 1/i);
    expect(scene.snaps[9].a11yLabel).toMatch(/cell 10/i);
  });

  it("provides at least `target` draggable counter entities of kind counter", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
    expect(counters.length).toBeGreaterThanOrEqual(7);
    for (const c of counters) {
      expect(c.draggable).toBe(true);
      expect(c.shape.type).toBe("circle");
      expect(c.occupies).toBeNull();
      expect(c.a11yLabel).toMatch(/counter/i);
    }
  });

  it("deriveAnswer returns count = 0 with an empty frame", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });
  });

  it("deriveAnswer counts cells occupied by a counter", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
    // place 3 counters into the first 3 cells
    moveEntityToSnap(scene, counters[0].id, scene.snaps[0].id);
    moveEntityToSnap(scene, counters[1].id, scene.snaps[1].id);
    moveEntityToSnap(scene, counters[2].id, scene.snaps[2].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 3 });
  });

  it("a placed-then-removed counter no longer counts", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
    moveEntityToSnap(scene, counters[0].id, scene.snaps[0].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
    // moving the same counter to a different cell keeps the total at 1 (vacates the old)
    moveEntityToSnap(scene, counters[0].id, scene.snaps[5].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
  });

  it("accepts (and threads) the cpaLevel parameter without throwing for every level", () => {
    for (const level of ["concrete", "pictorial", "abstract"] as const) {
      const scene = buildTenFrameScene(makeActivity(6, 1), level);
      expect(scene.snaps).toHaveLength(10);
    }
  });

  it("throws on a non ten_frame_build activity", () => {
    const wrong = { ...makeActivity(5, 1), type: "make_ten", addend: 3 } as unknown as Activity;
    expect(() => buildTenFrameScene(wrong, "concrete")).toThrow();
  });
});
