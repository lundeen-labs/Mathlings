import { describe, it, expect } from "vitest";
import { REGIONS } from "../rewards/catalog";
import { BANNER_PX, LANDSCAPE, MAP_INSETS, mapPlacement, PORTRAIT, SHORT_FRAME } from "./journey";

describe("the journey map's places", () => {
  it("gives every place a stage inside the painting, and Newton a spot of his own clear of every guide", () => {
    for (const layout of [LANDSCAPE, PORTRAIT]) {
      const guide = layout.width * layout.guideShare; // a guide's height on the painting
      for (const point of [...Object.values(layout.stages), layout.host]) {
        expect(point.x).toBeGreaterThan(0); // inside the painting, left to right
        expect(point.x).toBeLessThan(layout.width);
        expect(point.y).toBeGreaterThan(0); // and top to bottom
        expect(point.y).toBeLessThan(layout.height);
      }
      for (const region of REGIONS) {
        const stage = layout.stages[region.id]; // where this place's guide stands
        expect(stage, region.id).toBeDefined();
        // Newton and the guide never overlap: their feet are more than a guide's height apart
        expect(Math.hypot(stage.x - layout.host.x, stage.y - layout.host.y), `${layout.name} ${region.id}`).toBeGreaterThan(guide);
      }
    }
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
