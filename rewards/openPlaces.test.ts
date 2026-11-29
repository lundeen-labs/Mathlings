/**
 * The rewards follow `story/lands.ts`: when an area or a whole land opens there, it gets its skill
 * stickers, its thank-you sticker and (for a land besides the Jungle) its souvenir sticker, and the
 * sticker book gets its section, with no edit to the rewards code. These tests open places in a
 * mocked copy of the story data and read the catalogue again.
 */

import { describe, it, expect, vi, afterEach } from "vitest"; // repo convention: import the test API explicitly
import type { Land } from "../story/types"; // the land shape

/** Reloads the catalogue with the story's lands changed by `change`. Returns the fresh catalogue module. */
async function catalogueWith(change: (lands: readonly Land[]) => Land[]) {
  vi.resetModules(); // forget the catalogue built from the real lands
  vi.doMock("../story/lands", async (importOriginal) => {
    const real = await importOriginal<typeof import("../story/lands")>(); // the real story data and helpers
    const lands = change(real.LANDS); // the changed lands
    return { ...real, LANDS: lands, landById: (id: string) => lands.find((l) => l.id === id) }; // the same module with the changed lands
  });
  return import("./rewardCatalog"); // the catalogue built from the changed lands
}

afterEach(() => {
  vi.doUnmock("../story/lands"); // later tests read the real story
  vi.resetModules(); // and a catalogue built from it
});

describe("rewards follow the open places in story/lands.ts", () => {
  it("gives a Jungle area that stops being charted its stickers, in the Jungle's section", async () => {
    const { STICKERS, STICKER_SECTIONS, rewardById } = await catalogueWith((lands) =>
      lands.map((l) => (l.id === "jungle" ? { ...l, places: l.places.map((p) => (p.id === "jaguar_rocks" ? { ...p, charted: undefined } : p)) } : l)),
    ); // Jaguar Rocks opens
    const rocks = rewardById("sticker.place.jaguar_rocks"); // its thank-you
    expect(rocks?.rule).toEqual({ type: "placeHelped", place: "jaguar_rocks" }); // earned by helping it
    expect(rocks?.art.file).toContain("sprites/sage/"); // pictured by Sage, its guide
    const jungle = STICKER_SECTIONS.find((s) => s.id === "jungle"); // the Jungle's section
    expect(jungle?.stickers.map((r) => r.id)).toContain("sticker.place.jaguar_rocks"); // shown with the Jungle
    expect(STICKERS.map((r) => r.id)).toContain("sticker.skill.tally"); // the older stickers keep their ids
  });

  it("gives a charted land that opens its stickers, its souvenir and its own section", async () => {
    const { STICKER_SECTIONS, rewardById, souvenirName } = await catalogueWith((lands) => lands.map((l) => (l.id === "sky" ? { ...l, status: "open" } : l))); // the Sky Isles open
    const real = await vi.importActual<typeof import("../story/lands")>("../story/lands"); // the real story, to read the Sky Isles from
    const sky = real.LANDS.find((l) => l.id === "sky")!; // the Sky Isles
    for (const place of real.livePlaces(sky)) {
      expect(rewardById(`sticker.place.${place.id}`)?.name, place.id).toBe(`${place.name} thank-you`); // each place's thank-you
      for (const skill of place.skills) expect(rewardById(`sticker.skill.${skill}`), skill).toBeDefined(); // each skill's sticker
    }
    expect(rewardById("sticker.land.sky")?.name).toBe(souvenirName(sky.souvenir)); // the land's souvenir
    const order = STICKER_SECTIONS.map((s) => s.id); // the sections in book order
    expect(order.indexOf("sky")).toBeGreaterThan(order.indexOf("reef")); // a section of its own, after the reef (story order)
    expect(order.at(-1)).toBe("milestones"); // the milestones stay last
    for (const item of STICKER_SECTIONS.find((s) => s.id === "sky")!.stickers) expect(item.art.file, item.id).toMatch(/^sprites\//); // every picture is a shipped file path
  });
});
