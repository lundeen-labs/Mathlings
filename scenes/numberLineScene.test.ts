import { describe, it, expect } from "vitest";
import { buildNumberLineScene } from "./numberLineScene";
import { moveEntityToSnap } from "../interaction/scene";
import { tickX, AXIS_Y } from "../manipulatives/numberLineLayout";
import type { Activity, ActivityOf } from "../core/types";
import { gradeAnswer } from "../player/kernel";

function makeActivity(start: number, target: number, step?: number): Activity {
  return {
    id: "nl",
    type: "number_line_jump",
    start,
    target,
    ...(step !== undefined ? { step } : {}),
    skills: ["number_sense.count_on"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** The same activity, typed as the number-line member so a test can add its kind's fields. */
function line(start: number, target: number, step: number): ActivityOf<"number_line_jump"> {
  return { id: "nl", type: "number_line_jump", start, target, step, skills: ["number_sense.count_sequence"], cpa: "concrete", promptAudio: "a" };
}

describe("buildNumberLineScene", () => {
  it("builds a snap per integer tick 0..max (max = max(10, target)), cap 1 accepting markers", () => {
    const scene = buildNumberLineScene(makeActivity(0, 7), "concrete");
    // max = max(10, 7) = 10 → ticks 0..10 → 11 snaps
    expect(scene.snaps).toHaveLength(11);
    for (const snap of scene.snaps) {
      expect(snap.capacity).toBe(1);
      expect(snap.accepts).toEqual(["marker"]);
    }
  });

  it("a target beyond 10 widens the line to 0..target", () => {
    const scene = buildNumberLineScene(makeActivity(2, 14), "concrete");
    // max = max(10, 14) = 14 → ticks 0..14 → 15 snaps
    expect(scene.snaps).toHaveLength(15);
  });

  it("each tick snap is positioned at its layout x along the axis and labels its value", () => {
    const scene = buildNumberLineScene(makeActivity(0, 7), "concrete");
    for (let n = 0; n <= 10; n++) {
      const snap = scene.snaps.find((s) => s.id === `tick-${n}`)!;
      expect(snap).toBeDefined();
      expect(snap.pos.x).toBe(tickX(n));
      expect(snap.pos.y).toBe(AXIS_Y);
      expect(snap.a11yLabel).toMatch(new RegExp(`\\b${n}\\b`));
    }
  });

  it("has exactly one draggable marker entity, axis-constrained, starting on the start tick", () => {
    const scene = buildNumberLineScene(makeActivity(3, 9), "concrete");
    const markers = [...scene.entities.values()].filter((e) => e.kind === "marker");
    expect(markers).toHaveLength(1);
    const marker = markers[0];
    expect(marker.draggable).toBe(true);
    expect(marker.constraint?.type).toBe("axis");
    // sits at the start tick center
    expect(marker.pos.x).toBe(tickX(3));
    expect(marker.pos.y).toBe(AXIS_Y);
  });

  it("the marker occupies the start tick snap so an untouched line derives the start value", () => {
    const scene = buildNumberLineScene(makeActivity(3, 9), "concrete");
    const startSnap = scene.snaps.find((s) => s.id === "tick-3")!;
    expect(startSnap.occupants).toHaveLength(1);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 3 });
  });

  it("the axis constraint endpoints span tick 0 to tick max", () => {
    const scene = buildNumberLineScene(makeActivity(0, 12), "concrete");
    const marker = [...scene.entities.values()].find((e) => e.kind === "marker")!;
    const c = marker.constraint!;
    if (c.type !== "axis") throw new Error("expected axis constraint");
    expect(c.from).toEqual({ x: tickX(0), y: AXIS_Y });
    expect(c.to).toEqual({ x: tickX(12), y: AXIS_Y });
  });

  it("deriveAnswer reports the tick the marker currently occupies", () => {
    const scene = buildNumberLineScene(makeActivity(0, 7), "concrete");
    const marker = [...scene.entities.values()].find((e) => e.kind === "marker")!;
    moveEntityToSnap(scene, marker.id, "tick-7");
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 7 });
  });

  it("moving the marker vacates its old tick (one occupant total) and derives the new tick", () => {
    const scene = buildNumberLineScene(makeActivity(2, 9), "concrete");
    const marker = [...scene.entities.values()].find((e) => e.kind === "marker")!;
    // start occupies tick-2
    moveEntityToSnap(scene, marker.id, "tick-5");
    expect(scene.snaps.find((s) => s.id === "tick-2")!.occupants).toEqual([]);
    expect(scene.snaps.find((s) => s.id === "tick-5")!.occupants).toEqual([marker.id]);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 5 });
  });

  it("builds the same ticks at concrete and pictorial; the pictorial marker is a smaller plain mark", () => {
    const concrete = buildNumberLineScene(makeActivity(0, 8), "concrete");
    const pictorial = buildNumberLineScene(makeActivity(0, 8), "pictorial");
    expect(pictorial.snaps.map((s) => s.id)).toEqual(concrete.snaps.map((s) => s.id));
    const r = (s: typeof concrete) => {
      const shape = s.entities.get("marker")!.shape;
      return shape.type === "circle" ? shape.r : 0;
    };
    expect(r(pictorial)).toBeLessThan(r(concrete));
    expect(pictorial.entities.get("marker")!.constraint).toEqual(concrete.entities.get("marker")!.constraint);
  });

  it("a count back from past ten keeps its start on the line: ticks 0..max(10, start, target)", () => {
    // Coconut Countdown from 15 to 12: a line sized by the target alone would end at 12.
    const back: Activity = { ...line(15, 12, -3), variant: "count_back" };
    const scene = buildNumberLineScene(back, "concrete");
    expect(scene.snaps.map((s) => s.id).at(-1)).toBe("tick-15");
    expect(scene.snaps).toHaveLength(16);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 15 }); // the marker stands on the start
    moveEntityToSnap(scene, "marker", "tick-12");
    expect(gradeAnswer(back, scene.deriveAnswer(scene)).correct).toBe(true);
  });

  it("Vine Climb by Tens draws a knot every ten to 100, a hop apart, and grades the knot it lands on", () => {
    const tens: Activity = { ...line(20, 50, 30), variant: "decades", interval: 10 };
    for (const tier of ["concrete", "pictorial"] as const) {
      const scene = buildNumberLineScene(tens, tier);
      expect(scene.snaps.map((s) => s.id)).toEqual(Array.from({ length: 11 }, (_, i) => `tick-${i * 10}`));
      // one TICK_GAP between knots, the same pitch as a line of ones
      expect(scene.snaps[1].pos.x - scene.snaps[0].pos.x).toBe(tickX(1) - tickX(0));
      expect(scene.snaps[3].pos.x).toBe(tickX(30, 10));
      const marker = scene.entities.get("marker")!;
      expect(marker.pos.x).toBe(tickX(20, 10));
      const c = marker.constraint!;
      if (c.type !== "axis") throw new Error("expected axis constraint");
      expect(c.to).toEqual({ x: tickX(100, 10), y: AXIS_Y });
      expect(scene.deriveAnswer(scene)).toEqual({ kind: "position", value: 20 });
      moveEntityToSnap(scene, "marker", "tick-40");
      const short = scene.deriveAnswer(scene);
      expect(short).toEqual({ kind: "position", value: 40 });
      expect(gradeAnswer(tens, short)).toEqual({ correct: false, misconceptionTag: "skip.lost-place" });
      // a ten too far: the vine goes on past the answer, and losing count past it is the same slip
      moveEntityToSnap(scene, "marker", "tick-70");
      expect(gradeAnswer(tens, scene.deriveAnswer(scene))).toEqual({ correct: false, misconceptionTag: "skip.lost-place" });
      moveEntityToSnap(scene, "marker", "tick-50");
      expect(gradeAnswer(tens, scene.deriveAnswer(scene)).correct).toBe(true);
    }
  });

  it("Start Here's line runs to 20 past its target, and a landing past it is graded wrong", () => {
    const on: Activity = { ...line(7, 9, 2), variant: "count_on_from" };
    const scene = buildNumberLineScene(on, "concrete");
    expect(scene.snaps.map((s) => s.id).at(-1)).toBe("tick-20");
    moveEntityToSnap(scene, "marker", "tick-15");
    expect(gradeAnswer(on, scene.deriveAnswer(scene))).toEqual({ correct: false });
    moveEntityToSnap(scene, "marker", "tick-10");
    expect(gradeAnswer(on, scene.deriveAnswer(scene))).toEqual({ correct: false, misconceptionTag: "numberline.off-by-one" });
    moveEntityToSnap(scene, "marker", "tick-9");
    expect(gradeAnswer(on, scene.deriveAnswer(scene)).correct).toBe(true);
  });

  it("keeps a whole-number line one tick per number, as free play's frog log reads it", () => {
    const scene = buildNumberLineScene({ ...makeActivity(0, 20, 20) }, "concrete");
    expect(scene.snaps).toHaveLength(21);
    expect(scene.snaps.every((s, n) => s.id === `tick-${n}` && s.pos.x === tickX(n))).toBe(true);
  });

  it("abstract is answered on the AbstractPad, so building a scene for it throws", () => {
    expect(() => buildNumberLineScene(makeActivity(0, 8), "abstract")).toThrow(/AbstractPad/);
  });

  it("throws on a non number_line_jump activity", () => {
    const wrong = {
      ...makeActivity(0, 7),
      type: "ten_frame_build",
      target: 5,
      frames: 1,
    } as unknown as Activity;
    expect(() => buildNumberLineScene(wrong, "concrete")).toThrow();
  });
});
