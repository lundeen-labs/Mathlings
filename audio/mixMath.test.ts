import { describe, it, expect } from "vitest";
import {
  compressorMakeupDb,
  dbToGain,
  dipGains,
  duckDepths,
  effectsDuringSpeech,
  gainToDb,
  isTonal,
  LIMITER,
  type MixKind,
  NARRATION_LUFS,
  narrationTrimDb,
  powerSumLufs,
  sceneMix,
  voiceMarginLu,
} from "./mixMath";
import narrationLevels from "./narrationLevels.json";

const LEVELS = [0.2, 0.4, 0.6, 0.8, 1] as const; // the grown-up's five steps
const KINDS: MixKind[] = ["world", "land", "activity", "reading"];
const DEFAULTS = { music: 0.6, effects: 0.8 }; // settings/settings.ts defaults

describe("decibels and gains", () => {
  it("round-trips dB and gain, with silence at the bottom", () => {
    for (const db of [-60, -24, -6, 0, 3]) expect(gainToDb(dbToGain(db))).toBeCloseTo(db, 9);
    expect(dbToGain(-200)).toBe(0);
    expect(gainToDb(0)).toBe(Number.NEGATIVE_INFINITY);
    expect(gainToDb(0.6)).toBeCloseTo(-4.437, 3); // the default music level is -4.4 dB
  });

  it("adds loudness as power: two equal sounds are 3 LU louder, silence adds nothing", () => {
    expect(powerSumLufs([-30, -30])).toBeCloseTo(-26.99, 2);
    expect(powerSumLufs([-30, Number.NEGATIVE_INFINITY])).toBeCloseTo(-30, 9);
    expect(powerSumLufs([])).toBe(Number.NEGATIVE_INFINITY);
  });
});

describe("what each screen plays", () => {
  it("is silent on the name screens and quiet (effects only) for grown-ups", () => {
    for (const kind of ["silent", "quiet"] as const) {
      const mix = sceneMix(kind, { calm: false });
      expect(mix.musicDb).toBeNull();
      expect(mix.ambienceDb).toBeNull();
    }
  });

  it("breathes the motif 2 on, 1 off on a land page and 1 on, 1 off on the World map and in activities", () => {
    expect(sceneMix("land", { calm: false }).motifPattern).toEqual([1, 1, 0]);
    expect(sceneMix("world", { calm: false }).motifPattern).toEqual([1, 0]);
    expect(sceneMix("activity", { calm: false })).toMatchObject({ motif: "area", motifPattern: [1, 0], musicDb: -6, ambienceDb: -6 });
  });

  it("has no motif in calm mode, bed and ambience 6 dB down, and only ambience in a calm activity", () => {
    for (const kind of ["world", "land"] as const) expect(sceneMix(kind, { calm: true })).toMatchObject({ motif: null, musicDb: -6, ambienceDb: -6 });
    expect(sceneMix("activity", { calm: true })).toMatchObject({ motif: null, musicDb: null, ambienceDb: -8 });
  });

  it("plays only low-passed ambience in reading activities, never a motif (critique H5)", () => {
    for (const calm of [false, true]) {
      const mix = sceneMix("reading", { calm });
      expect(mix.musicDb).toBeNull();
      expect(mix.motif).toBeNull();
      expect(mix.ambienceLowpassHz).toBeLessThanOrEqual(3000);
    }
    expect(sceneMix("reading", { calm: true }).ambienceDb).toBe(-10);
  });

  it("turns the scene down 3 dB when the journal, My Jungle or a story moment is over it", () => {
    expect(sceneMix("land", { calm: false, aside: true })).toMatchObject({ musicDb: -3, ambienceDb: -3 });
  });
});

describe("the voice-first invariant", () => {
  it("keeps every line at least 15 LU above music and ambience at every setting, and 20 LU at the defaults", () => {
    for (const kind of KINDS) {
      for (const calm of [false, true]) {
        for (const aside of [false, true]) {
          for (const deviceVoice of [false, true]) {
            for (const music of LEVELS) {
              const margin = voiceMarginLu({ kind, calm, aside, deviceVoice, levels: { music, effects: 1 } });
              expect(margin, `${kind} calm=${calm} aside=${aside} device=${deviceVoice} music=${music}`).toBeGreaterThanOrEqual(15);
            }
            expect(voiceMarginLu({ kind, calm, aside, deviceVoice, levels: DEFAULTS })).toBeGreaterThanOrEqual(20);
          }
        }
      }
    }
  });

  it("still holds 15 LU with the loudest effect or cue that can sound during a line (critique H3)", () => {
    for (const kind of KINDS) {
      for (const effect of effectsDuringSpeech(kind)) {
        for (const calm of [false, true]) {
          for (const music of LEVELS) {
            for (const effects of LEVELS) {
              const margin = voiceMarginLu({ kind, calm, levels: { music, effects }, effect });
              expect(margin, `${kind} ${effect} calm=${calm} music=${music} effects=${effects}`).toBeGreaterThanOrEqual(15);
            }
          }
        }
      }
    }
  });

  it("keeps the distance whatever the narration's own level, by trimming the whole graph with it (critique M1)", () => {
    for (const narrationLufs of [-18, -21, -26]) {
      const margin = voiceMarginLu({ kind: "land", calm: false, levels: DEFAULTS, narrationLufs });
      expect(margin).toBeCloseTo(voiceMarginLu({ kind: "land", calm: false, levels: DEFAULTS, narrationLufs: -18 }), 6);
    }
    expect(narrationTrimDb(-16)).toBe(0); // a louder voice never makes the music louder
    expect(narrationTrimDb(-40)).toBe(-12); // and the trim is bounded
    expect(NARRATION_LUFS).toBe(narrationLevels.narrationLufs);
  });

  it("allows only noise effects during a line in a reading land, and keeps tonal effects off it", () => {
    expect(effectsDuringSpeech("reading")).toEqual(["tap", "pickup"]);
    for (const event of effectsDuringSpeech("reading")) expect(isTonal(event)).toBe(false);
    expect(isTonal("snap")).toBe(false);
    expect(isTonal("guide")).toBe(true);
  });

  it("ducks the device voice's lines 4 dB deeper, and releases slowly in activities so the music does not pump", () => {
    expect(duckDepths("land", true).music).toBe(duckDepths("land").music - 4);
    expect(duckDepths("activity").releaseTc * 3).toBeGreaterThanOrEqual(1.5); // about 1.5 s to 95% (critique M12)
    expect(duckDepths("reading").ambience).toBe(-14);
  });
});

describe("the limiter's make-up gain", () => {
  it("is +1.71 dB for a -3 dB, 20:1 hard knee (the W3C (1/fullRangeGain)^0.6 rule)", () => {
    expect(compressorMakeupDb(LIMITER.thresholdDb, LIMITER.ratio)).toBeCloseTo(1.71, 2);
    const fullRange = dbToGain(LIMITER.thresholdDb + 3 / LIMITER.ratio);
    expect(gainToDb((1 / fullRange) ** 0.6)).toBeCloseTo(compressorMakeupDb(), 9);
  });
});

describe("the dip crossfade between lands", () => {
  it("never has both scenes above -12 dB at the same moment", () => {
    const threshold = dbToGain(-12);
    for (let t = 0; t <= 4; t += 0.005) {
      const { old, next } = dipGains(t);
      expect(old > threshold && next > threshold, `t=${t.toFixed(3)}`).toBe(false);
    }
    expect(dipGains(0)).toEqual({ old: 1, next: 0 });
    expect(dipGains(4).next).toBeGreaterThan(0.99);
  });
});
