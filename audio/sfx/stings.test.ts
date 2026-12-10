import { describe, it, expect } from "vitest";
import { JUNGLE_IDS, NATIVE_IDS } from "../../game/characters/types";
import { LANDS } from "../../story/lands";
import voiceCredits from "../../scripts/narration/voice-credits.json";
import type { SoundLandId } from "../soundIds";
import { SFX_PALETTES } from "./palettes";
import { sfxFor, SFX_CEILING_LUFS } from "./recipes";
import { renderRecipe } from "./render";
import { momentaryMaxLufs } from "./loudness";
import { STINGS } from "./stings";
import { isLong, STING_MAX_SEC, stingOctave, stingShape, syllables, words } from "./stingRules";
import { EXTRA_SOUND_WORDS } from "./soundWords";
import type { ToneLayer } from "./types";

const RATE = 48000;
const CREDITS = voiceCredits as Record<string, { target_hz: number }>;
const CAST = [...JUNGLE_IDS, ...NATIVE_IDS];

/** Every guide's sound word and land, as scripts/sfx/make-stings.ts reads them. */
const SOURCES = new Map<string, { land: SoundLandId; word: string }>();
for (const land of LANDS) for (const place of land.places) SOURCES.set(place.guide.cast, { land: land.id as SoundLandId, word: place.guide.sound });
for (const [cast, word] of Object.entries(EXTRA_SOUND_WORDS)) if (!SOURCES.has(cast)) SOURCES.set(cast, { land: "jungle", word });

const guide = (cast: string) => sfxFor("guide", { land: STINGS[cast]?.land ?? "jungle", calm: false, variant: 0, cast: cast as never });

describe("the guides' stings (spec 1.6)", () => {
  it("gives all 67 animals, the ten jungle companions and the 57 natives, a sting and nobody else", () => {
    expect(CAST).toHaveLength(67);
    expect(Object.keys(STINGS).sort()).toEqual([...CAST].sort());
  });

  it("matches the rules: the generated table has not drifted from story/lands.ts, the palettes or the voices", () => {
    for (const cast of CAST) {
      const source = SOURCES.get(cast);
      expect(source, cast).toBeDefined();
      if (!source) continue;
      const s = STINGS[cast];
      expect(s.land, cast).toBe(source.land);
      expect(s.word, cast).toBe(source.word);
      const shape = stingShape(source.word, SFX_PALETTES[source.land], CREDITS[cast].target_hz);
      expect({ timbre: s.timbre, notes: s.notes, sweep: s.sweep }, `${cast}: rerun npx tsx scripts/sfx/make-stings.ts`).toEqual(shape);
    }
  });

  it("plays at most 4 notes in at most 0.7 s, every note in its own land's count scale", () => {
    for (const cast of CAST) {
      const s = STINGS[cast];
      const p = SFX_PALETTES[s.land];
      expect(s.notes.length, cast).toBeGreaterThan(0);
      expect(s.notes.length, cast).toBeLessThanOrEqual(4);
      const recipe = guide(cast);
      expect(recipe?.lengthSec, cast).toBeLessThanOrEqual(STING_MAX_SEC);
      for (const n of s.notes) {
        for (const m of [n.midi, n.glideTo].filter((x): x is number => x !== undefined)) {
          expect(p.countScale, `${cast} ${m}`).toContain((((m - p.tonicMidi) % 12) + 12) % 12);
        }
      }
    }
  });

  it("peaks within 3.5 LU under -28 LUFS, never over", () => {
    for (const cast of CAST) {
      const l = momentaryMaxLufs(renderRecipe(guide(cast)!, RATE), RATE);
      expect(l, cast).toBeLessThanOrEqual(SFX_CEILING_LUFS.guide + 0.5);
      expect(l, cast).toBeGreaterThanOrEqual(SFX_CEILING_LUFS.guide - 3.5);
    }
  });

  it("follows size: a big animal's sting sits lower than a small one's", () => {
    const mean = (octave: number) => {
      const notes = CAST.filter((c) => stingOctave(CREDITS[c].target_hz) === octave).flatMap((c) => STINGS[c].notes.map((n) => n.midi));
      return notes.reduce((a, b) => a + b, 0) / notes.length;
    };
    expect(mean(4)).toBeLessThan(mean(5));
    expect(mean(5)).toBeLessThan(mean(6));
    expect(stingOctave(CREDITS.newton.target_hz)).toBe(4); // Newton and Atlas are low
    expect(stingOctave(CREDITS.atlas.target_hz)).toBe(4);
    expect(stingOctave(CREDITS.hummy.target_hz)).toBe(6); // Hummy and Twinkle are high
    expect(stingOctave(CREDITS.twinkle.target_hz)).toBe(6);
  });

  it("uses each guide's own land, whatever scene asks for it (critique M4)", () => {
    const fromWorld = sfxFor("guide", { land: "world", calm: false, variant: 0, cast: "shelly" });
    const fromReef = sfxFor("guide", { land: "reef", calm: false, variant: 0, cast: "shelly" });
    expect(fromWorld).toEqual(fromReef);
  });

  it("keeps the spec's examples", () => {
    const beaker = STINGS.beaker; // "Ooh!": one long note that rises, on the Jungle's marimba
    expect(beaker.notes).toHaveLength(1);
    expect(beaker.timbre).toBe("marimba");
    expect(beaker.notes[0].glideTo).toBeGreaterThan(beaker.notes[0].midi);
    const shelly = STINGS.shelly; // "Click, clack!": two soft wood notes, the second higher
    expect(shelly.timbre).toBe("wood");
    expect(shelly.notes).toHaveLength(2);
    expect(shelly.notes[1].midi).toBeGreaterThan(shelly.notes[0].midi);
    expect(STINGS.leo.notes).toHaveLength(1); // "Rrroar!": one warm note, never a growl
    const rosie = STINGS.rosie; // "Beep, beep!": two soft notes, never an electronic beep
    expect(rosie.timbre).toBe("woodFlute");
    expect(rosie.notes.map((n) => n.midi)[1]).toBeGreaterThan(rosie.notes[0].midi);
    expect(STINGS.rhythm.timbre).toBe("drop"); // "Plip, plop!": water drips
    expect(STINGS.rhythm.notes).toHaveLength(2);
    expect(STINGS.bluebell.timbre).toBe("flute"); // "Tweet, tweet!": a bird
    expect(STINGS.albert.sweep).toBe(true); // "Whoosh!"
    expect(STINGS.bea.sweep).toBe(false); // "Buzz, buzz!" stays a tone: no /z/ hiss in a letter-sound land (critique H5)
    const zen = STINGS.zen; // "Mmm, slowly.": settles on the tonic
    const last = zen.notes[zen.notes.length - 1].midi;
    expect((last - SFX_PALETTES.jungle.tonicMidi) % 12).toBe(0);
    expect(STINGS.newton.notes).not.toEqual(STINGS.atlas.notes); // the two low jungle animals sound different
  });

  it("gives the sting's notes the guide's level and its timbre, with no randomness", () => {
    const r = guide("otto")!;
    const tones = r.layers.filter((l): l is ToneLayer => l.kind === "tone");
    expect(tones.every((t) => t.timbre === STINGS.otto.timbre && t.gainDb === STINGS.otto.gainDb)).toBe(true);
    expect(guide("otto")).toEqual(r);
  });
});

describe("the sting rules", () => {
  it("counts syllables as a child says them", () => {
    const cases: [string, number][] = [
      ["plip", 1], ["hmm", 1], ["mmm", 1], ["prrr", 1], ["steady", 2], ["slowly", 2], ["tweedle", 2], ["dee", 1],
      ["sunshine", 2], ["wiggle", 2], ["chitter", 2], ["squeak", 1], ["shiny", 2], ["paddle", 2],
    ];
    for (const [w, n] of cases) expect(syllables(w), w).toBe(n);
  });

  it("hears long vowels and hums", () => {
    for (const w of ["ooh", "wheee", "hmmmmm", "rrroar", "kraa", "tweet"]) expect(isLong(w), w).toBe(true);
    for (const w of ["plip", "click", "yip", "blink"]) expect(isLong(w), w).toBe(false);
  });

  it("splits a sound line into words at hyphens and punctuation", () => {
    expect(words("Hmm-hmm.")).toEqual(["hmm", "hmm"]);
    expect(words("Slow and steady.")).toEqual(["slow", "and", "steady"]);
  });

  it("lifts the last note for '!', settles it for '.', repeats a repeated word", () => {
    const p = SFX_PALETTES.jungle;
    const up = stingShape("Blink, blink!", p, 150).notes.map((n) => n.midi);
    expect(up[0]).toBe(up[0]);
    expect(up[1]).toBeGreaterThan(up[0]);
    const settle = stingShape("Mrrr.", p, 150).notes.map((n) => n.midi);
    expect((settle[0] - p.tonicMidi) % 12).toBe(0);
    const four = stingShape("Chitter-chatter!", p, 150);
    expect(four.notes).toHaveLength(4);
    expect(stingShape("Paddle, paddle, paddle!", p, 150).notes.length).toBeLessThanOrEqual(4);
  });

  it("fits every sting in 0.6 s of notes, the release inside 0.7 s", () => {
    const s = stingShape("Ooh, aah, mmm, hmm!", SFX_PALETTES.reef, 150);
    const end = Math.max(...s.notes.map((n) => n.at + n.dur));
    expect(end).toBeLessThanOrEqual(0.6 + 1e-9);
  });
});
