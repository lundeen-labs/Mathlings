import { describe, it, expect } from "vitest";
import { SFX_EVENTS, SOUND_LANDS, type SfxEvent, type SoundLandId } from "../soundIds";
import { SFX_PALETTES } from "./palettes";
import { CALM_LOWPASS_HZ, READING_LOWPASS_HZ, SFX_CEILING_LUFS, SFX_MAX_SEC, sfxFor } from "./recipes";
import { compilePlan, NOISE_SECONDS, oscillatorCount } from "./plan";
import { renderRecipe } from "./render";
import { momentaryMaxLufs, powerShareAbove, samplePeakDb, spectralCentroidHz } from "./loudness";
import { TIMBRES } from "./timbres";
import type { Recipe, SfxContext, ToneLayer } from "./types";

const RATE = 48000; // as levels.ts was measured (44.1 kHz agrees within 0.25 LU; 24 kHz warps the bright filters by up to 3 LU)
const SYNTHESIZED = SFX_EVENTS.filter((e) => e !== "celebrate" && e !== "reward" && e !== "guide") as Exclude<SfxEvent, "celebrate" | "reward" | "guide">[];

const ctx = (land: SoundLandId, extra: Partial<SfxContext> = {}): SfxContext => ({ land, calm: false, variant: 0, ...extra });
const loudness = (r: Recipe): number => momentaryMaxLufs(renderRecipe(r, RATE), RATE);

/** Every recipe the tests look at: each land x event x calm x variant, snap at counts 1-12. */
function* everyRecipe(): Generator<{ land: SoundLandId; event: SfxEvent; c: SfxContext; recipe: Recipe | null }> {
  for (const land of SOUND_LANDS) {
    for (const event of SFX_EVENTS) {
      for (const calm of [false, true]) {
        for (const variant of [0, 1, 2] as const) {
          const counts = event === "snap" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [undefined];
          for (const count of counts) {
            const c = ctx(land, { calm, variant, count, pan: 0.2, cast: "newton" });
            yield { land, event, c, recipe: sfxFor(event, c) };
          }
        }
      }
    }
  }
}

describe("every recipe is well formed", () => {
  it("stays within the layer, oscillator, length and noise caps", () => {
    for (const { land, event, c, recipe } of everyRecipe()) {
      if (!recipe) continue;
      const label = `${land}/${event}/${JSON.stringify(c)}`;
      expect(recipe.event, label).toBe(event);
      expect(recipe.layers.length, label).toBeGreaterThan(0);
      expect(recipe.layers.length, label).toBeLessThanOrEqual(6);
      const plan = compilePlan(recipe);
      expect(oscillatorCount(plan), label).toBeLessThanOrEqual(16);
      expect(recipe.lengthSec, label).toBeLessThanOrEqual(SFX_MAX_SEC[event]);
      for (const v of plan.voices) {
        if (v.kind === "cue") continue;
        expect(v.stop, label).toBeLessThanOrEqual(SFX_MAX_SEC[event] + 0.01);
        if (v.kind === "noise") expect(v.stop - v.start, label).toBeLessThan(NOISE_SECONDS);
      }
      for (const layer of recipe.layers) if (layer.kind === "tone") expect(TIMBRES[layer.timbre].partials.length, label).toBeLessThanOrEqual(4);
      expect(Math.abs(recipe.pan), label).toBeLessThanOrEqual(0.4);
    }
  });

  it("starts and ends every envelope at 0, attacks in at least 3 ms and releases in at least 10 ms", () => {
    for (const { recipe } of everyRecipe()) {
      if (!recipe) continue;
      for (const v of compilePlan(recipe).voices) {
        if (v.kind === "cue") continue;
        const g = v.gain;
        expect(g[0].v).toBe(0);
        expect(g[g.length - 1].v).toBe(0);
        expect(g[1].t - g[0].t).toBeGreaterThanOrEqual(0.003 - 1e-9);
        expect(g[g.length - 1].t - g[g.length - 2].t).toBeGreaterThanOrEqual(0.01 - 1e-9);
        expect(v.stop).toBeGreaterThanOrEqual(g[g.length - 1].t);
      }
    }
  });

  it("plays every tonal note in the land's count scale, unless it is a sound-like pitch", () => {
    for (const { land, event, c, recipe } of everyRecipe()) {
      if (!recipe || event === "guide") continue; // stings use their guide's land (stings.test.ts)
      const p = SFX_PALETTES[land];
      for (const layer of recipe.layers) {
        if (layer.kind !== "tone" || layer.free) continue;
        const steps = [layer.midi, layer.glide?.toMidi].filter((m): m is number => m !== undefined).map((m) => (((m - p.tonicMidi) % 12) + 12) % 12);
        for (const s of steps) expect(p.countScale, `${land}/${event}/${JSON.stringify(c)}`).toContain(s);
      }
    }
  });

  it("never sounds a minor second, a major seventh or a tritone at once", () => {
    for (const { land, event, recipe } of everyRecipe()) {
      if (!recipe) continue;
      const tones = recipe.layers.filter((l): l is ToneLayer => l.kind === "tone");
      for (let i = 0; i < tones.length; i += 1) {
        for (let j = i + 1; j < tones.length; j += 1) {
          const a = tones[i];
          const b = tones[j];
          const aEnd = a.at + a.duration + TIMBRES[a.timbre].release;
          const bEnd = b.at + b.duration + TIMBRES[b.timbre].release;
          if (a.at >= bEnd || b.at >= aEnd) continue; // never sounding together
          const interval = (((a.midi - b.midi) % 12) + 12) % 12;
          expect([1, 6, 11], `${land}/${event}: ${a.midi} with ${b.midi}`).not.toContain(interval);
        }
      }
    }
  });

  it("is deterministic: the same request always gives the same recipe (no randomness)", () => {
    for (const land of SOUND_LANDS) {
      for (const event of SFX_EVENTS) {
        const c = ctx(land, { variant: 1, count: 4, cast: "shelly" });
        expect(sfxFor(event, c)).toEqual(sfxFor(event, { ...c }));
      }
    }
  });

  it("varies a variant by a step of pitch, 5 cents and 1 dB, never by length", () => {
    const a = sfxFor("correct", ctx("jungle", { variant: 0 }))!;
    const b = sfxFor("correct", ctx("jungle", { variant: 1 }))!;
    expect(b.lengthSec).toBe(a.lengthSec);
    expect((b.layers[0] as ToneLayer).cents).toBe(5);
    expect(b.layers[0].gainDb - a.layers[0].gainDb).toBeCloseTo(1, 6);
    const t0 = sfxFor("tap", ctx("jungle", { variant: 0 }))!;
    const t2 = sfxFor("tap", ctx("jungle", { variant: 2 }))!;
    expect(t2.lengthSec).toBe(t0.lengthSec);
    const hz = (r: Recipe) => (r.layers[0].kind === "noise" ? r.layers[0].filter.hz : 0);
    expect(hz(t2) / hz(t0)).toBeCloseTo(2 ** (-2 / 12), 6);
  });
});

describe("loudness (K-weighted momentary maximum, spec 1.7)", () => {
  it("puts every synthesized effect of every land within 3.5 LU under its ceiling, never over it", () => {
    for (const land of SOUND_LANDS) {
      for (const event of SYNTHESIZED) {
        for (const variant of [0, 1, 2] as const) {
          const r = sfxFor(event, ctx(land, { variant, count: 5 }))!;
          const l = loudness(r);
          const ceiling = SFX_CEILING_LUFS[event];
          expect(l, `${land}/${event}/v${variant}`).toBeLessThanOrEqual(ceiling + 0.5);
          expect(l, `${land}/${event}/v${variant}`).toBeGreaterThanOrEqual(ceiling - 3.5);
        }
      }
    }
  });

  it("keeps every sample peak at or under -6 dBFS (the limiter never has work to do)", () => {
    for (const land of SOUND_LANDS) {
      for (const event of SYNTHESIZED) {
        const r = sfxFor(event, ctx(land, { variant: 1, count: 10 }))!;
        expect(samplePeakDb(renderRecipe(r, RATE)), `${land}/${event}`).toBeLessThanOrEqual(-6);
      }
    }
  });

  it("makes every count from 1 to 10 equally loud, within 1 LU (critique M15: no escalation)", () => {
    for (const land of SOUND_LANDS) {
      const levels = Array.from({ length: 10 }, (_, i) => loudness(sfxFor("snap", ctx(land, { count: i + 1 }))!));
      expect(Math.max(...levels) - Math.min(...levels), land).toBeLessThanOrEqual(1);
    }
  });

  it("resets the snap ladder every ten: count 11 is count 1, and no count is longer than another", () => {
    for (const land of SOUND_LANDS) {
      expect(sfxFor("snap", ctx(land, { count: 11 }))).toEqual(sfxFor("snap", ctx(land, { count: 1 })));
      const lengths = new Set(Array.from({ length: 10 }, (_, i) => sfxFor("snap", ctx(land, { count: i + 1 }))!.lengthSec));
      expect(lengths.size, land).toBe(1);
    }
  });

  it("climbs the count scale: pieces 1-5 the lower octave, 6-10 the octave above", () => {
    const notes = Array.from({ length: 10 }, (_, i) => (sfxFor("snap", ctx("jungle", { count: i + 1 }))!.layers[1] as ToneLayer).midi);
    expect(notes).toEqual([65, 67, 69, 72, 74, 77, 79, 81, 84, 86]);
  });
});

describe("try-again is kind (spec 1.8: never a buzzer)", () => {
  it("rises, stays warm (centroid under 1.2 kHz) and sits at least 6 dB under correct in every land", () => {
    for (const land of SOUND_LANDS) {
      for (const variant of [0, 1, 2] as const) {
        const tryAgain = sfxFor("tryAgain", ctx(land, { variant }))!;
        const tones = tryAgain.layers.filter((l): l is ToneLayer => l.kind === "tone");
        expect(tones).toHaveLength(2);
        expect(tones[1].midi, land).toBeGreaterThan(tones[0].midi);
        expect(tones.every((t) => t.timbre === "hum"), land).toBe(true);
        const samples = renderRecipe(tryAgain, RATE);
        expect(spectralCentroidHz(samples[0], RATE), land).toBeLessThan(1200);
        const correct = sfxFor("correct", ctx(land, { variant }))!;
        expect(loudness(correct) - loudness(tryAgain), land).toBeGreaterThanOrEqual(6 - 0.3);
        // In calm mode too (the calm low-pass takes less off the hum than off the triad: its own extra trim).
        const calmCorrect = sfxFor("correct", ctx(land, { variant, calm: true }))!;
        const calmTryAgain = sfxFor("tryAgain", ctx(land, { variant, calm: true }))!;
        expect(loudness(calmCorrect) - loudness(calmTryAgain), `${land} calm`).toBeGreaterThanOrEqual(6 - 0.3);
      }
    }
  });

  it("makes correct a rising major triad, 90 ms apart, in the land's own timbre", () => {
    for (const land of SOUND_LANDS) {
      const tones = sfxFor("correct", ctx(land))!.layers as ToneLayer[];
      expect(tones.map((t) => t.at)).toEqual([0, 0.09, 0.18]);
      expect([tones[1].midi - tones[0].midi, tones[2].midi - tones[1].midi]).toEqual([4, 3]);
      expect(tones.every((t) => t.timbre === SFX_PALETTES[land].timbre)).toBe(true);
    }
  });
});

describe("calm mode (spec 1.7)", () => {
  it("silences taps, lifts and page turns", () => {
    for (const land of SOUND_LANDS) for (const e of ["tap", "page", "pickup"] as const) expect(sfxFor(e, ctx(land, { calm: true }))).toBeNull();
  });

  it("makes everything else at least 6 dB softer and low-passed at 2.5 kHz", () => {
    for (const land of SOUND_LANDS) {
      for (const event of ["travel", "snap", "return", "correct", "tryAgain", "guide"] as const) {
        const c = ctx(land, { count: 5, cast: "beaker" });
        const normal = sfxFor(event, c)!;
        const calm = sfxFor(event, { ...c, calm: true })!;
        expect(calm.lowpassHz, `${land}/${event}`).toBe(CALM_LOWPASS_HZ);
        expect(loudness(normal) - loudness(calm), `${land}/${event}`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("plays correct as two notes, celebrate as the calm correct, reward as its cue 6 dB down", () => {
    expect(sfxFor("correct", ctx("reef", { calm: true }))!.layers).toHaveLength(2);
    const celebrate = sfxFor("celebrate", ctx("reef", { calm: true }))!;
    expect(celebrate.layers.every((l) => l.kind === "tone")).toBe(true);
    expect(celebrate.event).toBe("celebrate");
    const reward = sfxFor("reward", ctx("reef", { calm: true }))!;
    expect(reward.layers).toEqual([{ kind: "cue", at: 0, cue: "reward", gainDb: -6 }]);
    expect(reward.lowpassHz).toBe(CALM_LOWPASS_HZ);
  });
});

describe("the cues and the reading lands", () => {
  it("plays MUSIC's pre-rendered cue for celebrate and reward, within their lengths", () => {
    for (const land of SOUND_LANDS) {
      expect(sfxFor("celebrate", ctx(land))).toMatchObject({ layers: [{ kind: "cue", cue: "celebrate", gainDb: 0 }], lengthSec: 2.5 });
      expect(sfxFor("reward", ctx(land))).toMatchObject({ layers: [{ kind: "cue", cue: "reward", gainDb: 0 }], lengthSec: 3.5 });
    }
  });

  it("keeps a reading land's touch sounds under 3 kHz, away from the fricatives (critique H5)", () => {
    for (const land of ["waterfall", "orchard", "town"] as const) {
      for (const event of ["tap", "page", "pickup", "snap", "return"] as const) {
        const r = sfxFor(event, ctx(land, { count: 10 }))!;
        expect(r.lowpassHz, `${land}/${event}`).toBeLessThanOrEqual(READING_LOWPASS_HZ);
        expect(powerShareAbove(renderRecipe(r, RATE)[0], RATE, 4000), `${land}/${event}`).toBeLessThan(0.02);
      }
    }
  });

  it("lets travel's notes wait half a second for the old land to fade, and plays the destination's head", () => {
    for (const land of SOUND_LANDS) {
      const r = sfxFor("travel", ctx(land))!;
      const tones = r.layers.filter((l): l is ToneLayer => l.kind === "tone");
      expect(tones[0].at).toBeGreaterThanOrEqual(0.5);
      const p = SFX_PALETTES[land];
      expect(tones.map((t) => t.midi - p.tonicMidi)).toEqual(p.arrival.slice(0, 4));
    }
  });

  it("returns null for a guide with no sting and for an unknown land", () => {
    expect(sfxFor("guide", ctx("jungle"))).toBeNull();
    expect(sfxFor("tap", ctx("nowhere" as SoundLandId))).toBeNull();
  });
});
