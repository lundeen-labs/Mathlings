import { describe, it, expect } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { buildTrail, LANDSCAPE, lengthAtControl, PORTRAIT, pointAt, WALK, walkFrame } from "./journey";

describe("the journey trail", () => {
  for (const layout of [LANDSCAPE, PORTRAIT]) {
    it(`${layout.name}: passes exactly through every station, in map order, inside the scene`, () => {
      const trail = buildTrail(layout.controls);
      let last = -1;
      for (const region of REGIONS) {
        const index = layout.stops[region.id];
        expect(index, region.id).toBeDefined();
        const s = lengthAtControl(trail, index);
        expect(s).toBeGreaterThan(last);
        last = s;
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

  it("leaves room under every landscape sign for Newton at the map's 1280 by 800 width", () => {
    // The map is 883 px wide on a 1280 by 800 screen (see WorldMapView); Newton is 84 px tall.
    const newtonUnits = (84 / 883) * LANDSCAPE.width;
    expect(LANDSCAPE.signLift).toBeGreaterThan(newtonUnits);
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
