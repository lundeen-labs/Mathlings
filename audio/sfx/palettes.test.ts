import { describe, it, expect } from "vitest";
import { SFX_EVENTS, SOUND_LANDS } from "../soundIds";
import { WORLD_PATHS } from "../../world/graph";
import { degreeMidi, SFX_PALETTES } from "./palettes";
import { sfxFor } from "./recipes";
import { TIMBRES } from "./timbres";
import { MATERIALS } from "./materials";

// MUSIC's sheets are the contract's source (docs/plans/specs/audio-music-sfx.md section 1.2, revised by the critique).
interface Sheet { land: string; tonicMidi: number; scale: number[]; activityProfile: string; motif: { head: number[] } }
const SHEETS = import.meta.glob<{ default: Sheet }>("../../scripts/music/sheets/*.json", { eager: true });
const sheets = new Map(Object.values(SHEETS).map((m) => [m.default.land, m.default]));

describe("SFX palettes", () => {
  it("has one palette for each of the 15 soundscapes, keyed by its own land", () => {
    expect(Object.keys(SFX_PALETTES).sort()).toEqual([...SOUND_LANDS].sort());
    for (const land of SOUND_LANDS) expect(SFX_PALETTES[land].land).toBe(land);
  });

  it("gives every land all 11 events", () => {
    for (const land of SOUND_LANDS) {
      for (const event of SFX_EVENTS) {
        const ctx = { land, calm: false, variant: 0 as const, count: 3, cast: "newton" as const };
        expect(sfxFor(event, ctx), `${land}/${event}`).not.toBeNull();
      }
    }
  });

  it.skipIf(sheets.size === 0)("reads the same tonic, scale and motif head as the land's music sheet", () => {
    for (const land of SOUND_LANDS) {
      const sheet = sheets.get(land);
      const p = SFX_PALETTES[land];
      expect(sheet, land).toBeDefined();
      if (!sheet) continue;
      expect(p.tonicMidi, land).toBe(sheet.tonicMidi);
      expect([...p.arrival], land).toEqual(sheet.motif.head);
      for (const step of p.countScale) expect(sheet.scale, `${land} count step ${step}`).toContain(step % 12);
      expect(p.reading, land).toBe(sheet.activityProfile === "quiet"); // the reading lands are the quiet ones
    }
  });

  it("counts on five rising steps from the tonic, and every arrival note is one of them", () => {
    for (const p of Object.values(SFX_PALETTES)) {
      expect(p.countScale).toHaveLength(5);
      expect(p.countScale[0]).toBe(0);
      for (let i = 1; i < 5; i += 1) expect(p.countScale[i]).toBeGreaterThan(p.countScale[i - 1]);
      for (const semi of p.arrival) expect(p.countScale, `${p.land} arrival ${semi}`).toContain(((semi % 12) + 12) % 12);
    }
  });

  it("makes success a major triad in every land, Dorian ones included (critique M3)", () => {
    for (const p of Object.values(SFX_PALETTES)) {
      const [a, b, c] = p.correct;
      expect([b - a, c - b], p.land).toEqual([4, 3]);
      for (const s of p.correct) expect(p.countScale, p.land).toContain(s);
    }
  });

  it("makes try-again a rising whole step inside the count scale", () => {
    for (const p of Object.values(SFX_PALETTES)) {
      expect(p.tryAgain[1] - p.tryAgain[0], p.land).toBe(2);
      for (const s of p.tryAgain) expect(p.countScale, p.land).toContain(s);
    }
  });

  it("never gives two neighbours on the World map the same timbre or the same material (critique M2)", () => {
    for (const path of WORLD_PATHS) {
      const a = SFX_PALETTES[path.from as keyof typeof SFX_PALETTES];
      const b = SFX_PALETTES[path.to as keyof typeof SFX_PALETTES];
      expect(a.timbre, `${path.from}-${path.to}`).not.toBe(b.timbre);
      expect(a.material, `${path.from}-${path.to}`).not.toBe(b.material);
    }
  });

  it("keeps the travel whoosh at or under 500 Hz, below the speech band (critique L3)", () => {
    for (const p of Object.values(SFX_PALETTES)) {
      expect(p.travelColour.lowHz).toBeGreaterThanOrEqual(100);
      expect(p.travelColour.highHz).toBeLessThanOrEqual(500);
    }
  });

  it("marks exactly the three reading lands", () => {
    const reading = Object.values(SFX_PALETTES).filter((p) => p.reading).map((p) => p.land).sort();
    expect(reading).toEqual(["orchard", "town", "waterfall"]);
  });

  it("names only timbres and materials the synth has", () => {
    for (const p of Object.values(SFX_PALETTES)) {
      expect(TIMBRES[p.timbre], p.land).toBeDefined();
      expect(MATERIALS[p.material], p.land).toBeDefined();
    }
  });

  it("turns count-scale degrees into notes over two octaves", () => {
    const jungle = SFX_PALETTES.jungle; // F major pentatonic, F4 = 65
    expect([0, 1, 2, 3, 4, 5, 9].map((d) => degreeMidi(jungle, d))).toEqual([65, 67, 69, 72, 74, 77, 86]);
    expect(degreeMidi(jungle, -1)).toBe(62);
    expect(degreeMidi(jungle, 0, 5)).toBe(77);
  });
});
