import { describe, it, expect } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { REGION_VARIANT } from "../game/environment/JungleBackdrop"; // the places whose stage is painted
import { LANDS } from "../story/lands"; // each station's topic, the words on its card
import { BANNER_PX, buildTrail, LANDSCAPE, lengthAtControl, MAP_INSETS, mapPlacement, PORTRAIT, pointAt, SHORT_FRAME, WALK, walkFrame } from "./journey";
import { type Box as ChipBoxT, chipField, chipFontPx, chipMaxWidth, type ChipSpot, drawnBox, guideBox, narrowChip, placeChips } from "./WorldMapView";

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

  /**
   * Model of WorldMapView's label chips (§3.2), run through the map's own solver (`placeChips` over
   * `chipField`): each guide is its focused box (`guideBox`, grown by FOCUS_GROW, with its stage), each
   * chip rests CHIP_GAP above it (`chipBox`) at its topic's size in Atkinson at `chipFontPx`, capped at
   * `chipMaxWidth`, and gets its narrow two-line form (`narrowChip`). Widths err wide: the pill is 60 px
   * at 16 px, the topic 0.58 em a character (Chromium measures 0.51-0.54), one line 1.15 em plus 10.6 px
   * of padding and border, two lines 2.3 em plus 10.2 (the heights measured at 16 and 20 px). Newton is
   * a guide-sized box standing on each place's stop.
   */
  function chipsAt(layout: typeof LANDSCAPE, w: number, h: number) {
    const rect = mapPlacement(layout, w, h);
    const s = rect.width / layout.width;
    const g = Math.max(56, Math.round(rect.width * layout.guideShare));
    const f = chipFontPx(g);
    const topicOf = (id: string) => LANDS[0].places.find((p) => p.id === id)?.topic ?? "";
    const spots: ChipSpot[] = REGIONS.map((r) => {
      const topic = topicOf(r.id);
      const oneLine = Math.ceil((60 * f) / 16 + 0.25 * f + 0.58 * f * topic.length + 20);
      const max = chipMaxWidth(g, topic, f);
      const cw = Math.min(oneLine, max);
      const ch = oneLine <= max ? Math.ceil(1.15 * f + 10.6) : Math.ceil(2.3 * f + 10.2);
      const stage = layout.stages[r.id];
      return { id: r.id, x: stage.x * s, feetY: stage.y * s, guide: g, w: cw, h: ch, narrow: narrowChip(g, topic, { w: cw, h: ch }) };
    });
    const placed = placeChips(spots, chipField(layout, buildTrail(layout.controls), rect, { w, h }, []));
    const newton = REGIONS.map((r): [string, ChipBoxT] => {
      const p = layout.controls[layout.stops[r.id]];
      return [r.id, { x0: p.x * s - g / 2, y0: p.y * s - 0.95 * g, x1: p.x * s + g / 2, y1: p.y * s + 0.05 * g }];
    });
    return { spots, placed, newton };
  }
  const meet = (a: ChipBoxT, b: ChipBoxT) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);

  it("keeps every label chip clear of every other chip, every guide and Newton at every stop on landscape tablets and laptops", () => {
    for (const [w, h] of [[1366, 1024], [1280, 860], [1024, 768], [1920, 1080], [1180, 820], [1112, 834], [1280, 720], [1366, 768], [1133, 744]] as [number, number][]) {
      const { spots, placed, newton } = chipsAt(LANDSCAPE, w, h);
      for (const a of spots) {
        const chip = drawnBox(a, placed[a.id]);
        expect(placed[a.id].clear, `${w}x${h}: ${a.id}'s chip finds a clear spot`).toBe(true);
        for (const b of spots.filter((x) => x.id !== a.id)) {
          expect(meet(chip, drawnBox(b, placed[b.id])), `${w}x${h}: ${a.id}'s chip and ${b.id}'s chip`).toBe(false);
          expect(meet(chip, guideBox(b)), `${w}x${h}: ${a.id}'s chip and ${b.id}'s guide`).toBe(false);
        }
        for (const [stop, n] of newton) {
          expect(meet(chip, n), `${w}x${h}: ${a.id}'s chip and Newton at ${stop}`).toBe(false);
          expect(meet(guideBox(a), n), `${w}x${h}: ${a.id}'s guide (focused) and Newton at ${stop}`).toBe(false); // he never walks into a guide
        }
      }
    }
  });

  it("keeps every chip clear of the other chips and guides on upright tablets; there Newton can stand under the chip of the place he is beside, or at a neighbour guide's edge", () => {
    // The solver does not treat Newton as an obstacle (docs/curriculum/architecture.md §6 records it):
    // on an upright tablet the chip over the guide next to his stop can cover his head while he waits there.
    for (const [w, h] of [[768, 1024], [810, 1080], [820, 1180], [834, 1194], [1024, 1366]] as [number, number][]) {
      const { spots, placed, newton } = chipsAt(PORTRAIT, w, h);
      // Upright, Newton waiting at three stops stands at the edge of a neighbour's (focused) guide: an exact
      // list, recorded with its measurements in docs/curriculum/architecture.md §6, so a new one fails here.
      const touching = spots.flatMap((a) => newton.filter(([, n]) => meet(guideBox(a), n)).map(([stop]) => `${a.id}@${stop}`));
      expect(touching.sort(), `${w}x${h}`).toEqual(["fact_forest@hammock_hollow", "place_valley@balance_bay", "place_valley@jaguar_rocks"]);
      for (const a of spots) {
        const chip = drawnBox(a, placed[a.id]);
        expect(placed[a.id].clear, `${w}x${h}: ${a.id}'s chip finds a clear spot`).toBe(true);
        for (const b of spots.filter((x) => x.id !== a.id)) {
          expect(meet(chip, drawnBox(b, placed[b.id])), `${w}x${h}: ${a.id}'s chip and ${b.id}'s chip`).toBe(false);
          expect(meet(chip, guideBox(b)), `${w}x${h}: ${a.id}'s chip and ${b.id}'s guide`).toBe(false);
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
