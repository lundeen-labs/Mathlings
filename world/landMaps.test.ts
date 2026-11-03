// Every land's painted map: its row in land-maps.json matches the land's story places exactly, its stages lie on the
// painting, its packed painting and motion mask ship, and the placement keeps every guide and its card on screen.
import { existsSync } from "node:fs"; // the packed files on disk
import { resolve } from "node:path"; // paths from the repo root
import { describe, expect, it } from "vitest";
import { BANNER_PX } from "../worldmap/journey";
import { WORLD_LANDS } from "./graph";
import maps from "./land-maps.json";
import { LAND_GUIDE_SHARE, landMap, landPlacement } from "./landMaps";
import { storyLand } from "./state";

const ROOT = resolve(import.meta.dirname, ".."); // the repo root
const PAINTED = Object.keys(maps).filter((k) => !k.startsWith("_")); // the lands with a chosen painting

describe("land maps", () => {
  it("paints only real lands beyond the Jungle, each with a stage for exactly its own places", () => {
    expect(PAINTED.length).toBeGreaterThan(0); // at least one land is painted
    for (const id of PAINTED) {
      expect(WORLD_LANDS.some((l) => l.id === id), `${id} is a land`).toBe(true); // a land of the World
      expect(id, "the Jungle has its own map").not.toBe("jungle"); // worldmap/journey.ts draws the Jungle
      const map = landMap(id); // its map
      expect(map).not.toBeNull(); // read back
      const places = storyLand(id).places.map((p) => p.id).sort(); // the land's places
      expect(Object.keys(map?.stages ?? {}).sort(), `${id}'s stages`).toEqual(places); // one stage per place, no strays
      for (const [placeId, s] of Object.entries(map?.stages ?? {})) {
        expect(s.x, `${placeId} x`).toBeGreaterThan(0); // on the painting
        expect(s.x, `${placeId} x`).toBeLessThan(map?.width ?? 0);
        expect(s.y, `${placeId} y`).toBeGreaterThan(0);
        expect(s.y, `${placeId} y`).toBeLessThan(map?.height ?? 0);
      }
    }
  });

  it("ships every painted land's picture and motion mask", () => {
    for (const id of PAINTED) {
      expect(existsSync(resolve(ROOT, `public/sprites/lands/${id}/map.webp`)), `${id} map`).toBe(true); // the painting
      expect(existsSync(resolve(ROOT, `public/sprites/lands/${id}/mask_map.webp`)), `${id} mask`).toBe(true); // its motion mask
    }
  });

  it("has no map for a land that is not painted yet, nor for the doc key", () => {
    expect(landMap("_doc")).toBeNull(); // the JSON's explanation is not a land
    expect(landMap("atlantis")).toBeNull(); // nor is an unknown id
  });

  it("places the painting so every guide, its stage and its card fit between the insets", () => {
    const insets = { top: 60, bottom: 72, left: 68, right: 68 }; // host row above, arrows round the edges
    for (const id of PAINTED) {
      const map = landMap(id);
      if (!map) continue; // read above
      for (const [w, h] of [
        [1280, 720], // a laptop
        [1024, 700], // a tablet held sideways
        [740, 330], // a phone held sideways
      ]) {
        const r = landPlacement(map, w, h, insets); // where the painting goes
        const scale = r.width / map.width; // CSS px per painting pixel
        const guide = LAND_GUIDE_SHARE * map.width * scale; // a guide's height on screen
        for (const s of Object.values(map.stages)) {
          const x = r.left + s.x * scale; // the stage on screen
          const y = r.top + s.y * scale;
          expect(x, `${id} ${w}x${h}`).toBeGreaterThanOrEqual(insets.left - 0.5); // clear of the west arrows
          expect(x, `${id} ${w}x${h}`).toBeLessThanOrEqual(w - insets.right + 0.5); // and the east ones
          expect(y - guide - BANNER_PX, `${id} ${w}x${h}`).toBeGreaterThanOrEqual(insets.top - 0.5); // the card over the guide clears the host
          expect(y, `${id} ${w}x${h}`).toBeLessThanOrEqual(h - insets.bottom + 0.5); // the feet clear the bottom arrows
        }
      }
    }
  });
});
