import { describe, it, expect } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { REGION_VARIANT } from "../game/environment/JungleBackdrop"; // the places whose stage is painted
import { BANNER_PX, buildTrail, LANDSCAPE, lengthAtControl, MAP_INSETS, mapPlacement, PORTRAIT, pointAt, SHORT_FRAME, WALK, walkFrame } from "./journey";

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

  it("never stands two guides on top of each other", () => {
    for (const layout of [LANDSCAPE, PORTRAIT]) {
      const guide = layout.width * layout.guideShare; // a guide's height, and about its width
      const stages = REGIONS.map((r) => [r.id, layout.stages[r.id]] as const);
      for (const [i, [a, pa]] of stages.entries()) {
        for (const [b, pb] of stages.slice(i + 1)) {
          const apart = Math.abs(pa.x - pb.x) >= guide || Math.abs(pa.y - pb.y) >= guide; // the two guides' boxes do not meet
          expect(apart, `${layout.name}: ${a} and ${b}`).toBe(true);
        }
      }
    }
  });

  it("frames the map exactly as the four painted stages did: the interim stations sit inside their box", () => {
    const painted = Object.keys(REGION_VARIANT); // the places with a painted stage
    for (const layout of [LANDSCAPE, PORTRAIT]) {
      const pick = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([id]) => painted.includes(id)));
      const paintedOnly = { ...layout, stages: pick(layout.stages), stops: pick(layout.stops) };
      for (const [w, h] of [[1366, 1024], [1024, 768], [390, 844], [667, 375], [2560, 1080]] as [number, number][]) {
        expect(mapPlacement(layout, w, h), `${layout.name} ${w}x${h}`).toEqual(mapPlacement(paintedOnly, w, h));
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

describe("mapPlacement", () => {
  const screens: [number, number][] = [[1896, 879], [1280, 860], [1024, 768], [2560, 1080], [1366, 1024]];
  it.each(screens)("every guide and its stage is on a %ix%i screen, clear of the insets", (w, h) => {
    const r = mapPlacement(LANDSCAPE, w, h);
    const scale = r.width / LANDSCAPE.width;
    const guide = LANDSCAPE.guideShare * r.width;
    for (const stage of Object.values(LANDSCAPE.stages)) {
      const x = r.left + stage.x * scale;
      const y = r.top + stage.y * scale;
      expect(x - guide / 2).toBeGreaterThanOrEqual(0);
      expect(x + guide / 2).toBeLessThanOrEqual(w);
      expect(y - guide - BANNER_PX).toBeGreaterThanOrEqual(MAP_INSETS.landscape.top - 0.5);
      expect(y).toBeLessThanOrEqual(h - MAP_INSETS.landscape.bottom);
    }
  });

  it.each([[667, 375], [844, 390], [915, 412]] as [number, number][])(
    "a %ix%i sideways phone gets a larger map from the short frame, every guide clear of its chrome",
    (w, h) => {
      const tablet = mapPlacement(LANDSCAPE, w, h);
      const r = mapPlacement(LANDSCAPE, w, h, SHORT_FRAME);
      expect(r.width).toBeGreaterThan(tablet.width * 1.1); // the short frame gives the phone a bigger map
      const scale = r.width / LANDSCAPE.width;
      const guide = LANDSCAPE.guideShare * r.width;
      for (const stage of Object.values(LANDSCAPE.stages)) {
        const x = r.left + stage.x * scale;
        const y = r.top + stage.y * scale;
        expect(x - guide / 2).toBeGreaterThanOrEqual(0);
        expect(x + guide / 2).toBeLessThanOrEqual(w);
        expect(y - guide - SHORT_FRAME.banner).toBeGreaterThanOrEqual(SHORT_FRAME.top - 0.5);
        expect(y).toBeLessThanOrEqual(h - SHORT_FRAME.bottom);
      }
    },
  );

  it("phones fit the tall map the same way", () => {
    const r = mapPlacement(PORTRAIT, 390, 844);
    const scale = r.width / PORTRAIT.width;
    for (const stage of Object.values(PORTRAIT.stages)) {
      expect(r.top + stage.y * scale).toBeLessThanOrEqual(844 - MAP_INSETS.portrait.bottom);
      expect(r.left + stage.x * scale).toBeLessThanOrEqual(390);
    }
  });
});
