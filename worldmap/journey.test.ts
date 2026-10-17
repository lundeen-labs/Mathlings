import { describe, it, expect } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { buildTrail, LANDSCAPE, lengthAtControl, PORTRAIT, pointAt, WALK, walkFrame } from "./journey";

describe("the journey trail", () => {
  for (const layout of [LANDSCAPE, PORTRAIT]) {
    // The painted world is a hub: the path runs up the middle and the places sit on both sides of it,
    // so each place has its own stop on the path, but not in unlock order along it.
    it(`${layout.name}: passes exactly through every place's own stop, inside the scene`, () => {
      const trail = buildTrail(layout.controls);
      const used = new Set<number>();
      for (const region of REGIONS) {
        const index = layout.stops[region.id];
        expect(index, region.id).toBeDefined();
        expect(used.has(index), region.id).toBe(false);
        used.add(index);
        const s = lengthAtControl(trail, index);
        const p = pointAt(trail, s);
        expect(p.x).toBeCloseTo(layout.controls[index].x, 6);
        expect(p.y).toBeCloseTo(layout.controls[index].y, 6);
      }
      for (const p of trail.points) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(layout.width);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(layout.height);
      }
      expect(trail.d.startsWith("M ")).toBe(true);
    });
  }

  it("gives every place a stage inside the painting, apart from Newton's stop on the path", () => {
    for (const layout of [LANDSCAPE, PORTRAIT]) {
      for (const region of REGIONS) {
        const stage = layout.stages[region.id];
        expect(stage.x).toBeGreaterThan(0);
        expect(stage.x).toBeLessThan(layout.width);
        expect(stage.y).toBeGreaterThan(0);
        expect(stage.y).toBeLessThan(layout.height);
        const stop = layout.controls[layout.stops[region.id]];
        // the guide and Newton never stand on the same spot
        expect(Math.hypot(stage.x - stop.x, stage.y - stop.y)).toBeGreaterThan(layout.width * layout.guideShare);
      }
    }
  });

  it("clamps to its ends", () => {
    const trail = buildTrail(LANDSCAPE.controls);
    expect(pointAt(trail, -50)).toMatchObject(LANDSCAPE.controls[0]);
    expect(pointAt(trail, trail.total + 50)).toMatchObject(LANDSCAPE.controls[LANDSCAPE.controls.length - 1]);
  });
});

describe("Newton's walk", () => {
  const trail = buildTrail(LANDSCAPE.controls);
  const from = lengthAtControl(trail, 1);
  const to = lengthAtControl(trail, 5);

  it("covers ground at his walking pace and lands exactly on the station", () => {
    const after1s = walkFrame(trail, from, to, 1000);
    expect(after1s.s - from).toBeCloseTo(WALK.speed, 6);
    const end = walkFrame(trail, from, to, 60_000);
    expect(end).toMatchObject({ s: to, done: true, lift: 0, squash: 0 });
  });

  it("hops: off the ground mid-stride, on it between strides, never higher than a hop", () => {
    const strideMs = (WALK.stride / WALK.speed) * 1000;
    expect(walkFrame(trail, from, to, strideMs / 2).lift).toBeCloseTo(WALK.hop, 6);
    expect(walkFrame(trail, from, to, strideMs).lift).toBeLessThan(0.01);
    for (let t = 0; t < 3000; t += 37) expect(walkFrame(trail, from, to, t).lift).toBeLessThanOrEqual(WALK.hop + 1e-9);
  });

  it("faces the way he is going", () => {
    // The landscape trail runs left to right, so walking forward faces right and back faces left.
    expect(walkFrame(trail, from, to, 100).facing).toBe(1);
    expect(walkFrame(trail, to, from, 100).facing).toBe(-1);
  });
});
