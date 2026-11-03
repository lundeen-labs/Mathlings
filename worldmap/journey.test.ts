import { describe, it, expect } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { REGION_VARIANT } from "../game/environment/JungleBackdrop"; // the places whose stage is painted
import { LANDS } from "../story/lands"; // each station's topic, the words on its card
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

  it("keeps every station, its topic card and Newton at every stop clear of each other on tablet and laptop screens", () => {
    // Model of WorldMapView: a station is a guide-sized square standing on its stage (at least 56 px); its
    // card sits 4 px above it, centred, or flush with the guide's outer side near the map's edge. Card
    // widths are an upper bound measured in the browser for the 0.95rem card: 115 px plus 8.6 px a character
    // of the topic ("Counting" 181 px, "Adding & Taking Away" 280 px), 30 px tall.
    type Box = [number, number, number, number];
    const meet = (a: Box, b: Box) => Math.min(a[2], b[2]) > Math.max(a[0], b[0]) && Math.min(a[3], b[3]) > Math.max(a[1], b[1]);
    const topic = (id: string) => LANDS[0].places.find((p) => p.id === id)?.topic ?? "";
    for (const [w, h] of [[1366, 1024], [1280, 860], [1024, 768], [1920, 1080]] as [number, number][]) {
      const r = mapPlacement(LANDSCAPE, w, h);
      const s = r.width / LANDSCAPE.width;
      const g = Math.max(56, Math.round(r.width * LANDSCAPE.guideShare));
      const boxes = REGIONS.map((region) => {
        const stage = LANDSCAPE.stages[region.id];
        const cx = r.left + stage.x * s;
        const by = r.top + stage.y * s;
        const cw = 115 + 8.6 * topic(region.id).length;
        const edge = stage.x > LANDSCAPE.width * 0.8 ? "right" : stage.x < LANDSCAPE.width * 0.2 ? "left" : "middle";
        const right = edge === "right" ? cx + g / 2 + 6 : edge === "left" ? cx - g / 2 - 6 + cw : cx + cw / 2;
        return { id: region.id, guide: [cx - g / 2, by - g, cx + g / 2, by] as Box, card: [right - cw, by - g - 34, right, by - g - 4] as Box };
      });
      const newton = Object.values(LANDSCAPE.stops).map((i): Box => {
        const p = LANDSCAPE.controls[i];
        const cx = r.left + p.x * s;
        const cy = r.top + p.y * s;
        return [cx - g / 2, cy - 0.95 * g, cx + g / 2, cy + 0.05 * g];
      });
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          for (const [x, y] of [[a.guide, b.guide], [a.guide, b.card], [a.card, b.guide], [a.card, b.card]] as [Box, Box][]) {
            expect(meet(x, y), `${w}x${h}: ${a.id} and ${b.id}`).toBe(false);
          }
        }
        for (const n of newton) expect(meet(a.guide, n) || meet(a.card, n), `${w}x${h}: Newton on ${a.id}`).toBe(false);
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
