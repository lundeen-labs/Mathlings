import { describe, it, expect } from "vitest";
import { biquad, compilePlan, envAt, midiToHz, noiseSamples, panGains } from "./plan";
import { renderRecipe } from "./render";
import { kWeightDb, momentaryMaxLufs, samplePeakDb, shortTermMaxLufs, spectralCentroidHz } from "./loudness";
import type { Recipe } from "./types";

const RATE = 48000;

/** One sine-like tone (the "hum" timbre's fundamental dominates) as a recipe. */
const tone = (midi: number, extra: Partial<Recipe> = {}): Recipe => ({
  event: "correct",
  layers: [{ kind: "tone", at: 0.05, timbre: "hum", midi, duration: 0.5, gainDb: -12 }],
  lengthSec: 0.65,
  pan: 0,
  ...extra,
});

describe("the plan's automation follows Web Audio's formulas", () => {
  it("ramps linearly and exponentially between points, and is 0 before the first", () => {
    const points = [
      { t: 0.1, v: 0, ramp: "set" as const },
      { t: 0.2, v: 1, ramp: "linear" as const },
      { t: 0.4, v: 0.01, ramp: "exp" as const },
      { t: 0.5, v: 0, ramp: "linear" as const },
    ];
    expect(envAt(points, 0.05)).toBe(0);
    expect(envAt(points, 0.15)).toBeCloseTo(0.5, 9);
    expect(envAt(points, 0.3)).toBeCloseTo(0.1, 9); // halfway down an exponential from 1 to 0.01
    expect(envAt(points, 0.45)).toBeCloseTo(0.005, 9);
    expect(envAt(points, 0.6)).toBe(0);
  });

  it("drops partials above 9 kHz", () => {
    const high = compilePlan({ event: "snap", layers: [{ kind: "tone", at: 0, timbre: "marimba", midi: 96, duration: 0.1, gainDb: -20 }], lengthSec: 0.2, pan: 0 });
    for (const v of high.voices) if (v.kind === "osc") expect(v.hz).toBeLessThanOrEqual(9000);
    expect(high.voices.length).toBe(2); // C7 (2,093 Hz): its 4th partial (8,372 Hz) stays, its 10th goes
  });
});

describe("the reference renderer", () => {
  it("plays a tone at its pitch, centred, at the level asked for", () => {
    const [l, r] = renderRecipe(tone(69), RATE);
    expect(l).toEqual(r);
    expect(spectralCentroidHz(l.subarray(Math.round(0.1 * RATE)), RATE)).toBeGreaterThan(430);
    expect(spectralCentroidHz(l.subarray(Math.round(0.1 * RATE)), RATE)).toBeLessThan(470);
    expect(samplePeakDb([l])).toBeCloseTo(-12 - 3.01, 0); // the equal-power pan puts each side 3 dB down
  });

  it("pans with equal power", () => {
    const [gl, gr] = panGains(0.4);
    expect(gl * gl + gr * gr).toBeCloseTo(1, 9);
    expect(gr).toBeGreaterThan(gl);
    const [l, r] = renderRecipe(tone(69, { pan: -0.4 }), RATE);
    expect(samplePeakDb([l])).toBeGreaterThan(samplePeakDb([r]));
  });

  it("low-passes the whole recipe when asked (calm mode)", () => {
    const bright = renderRecipe(tone(93), RATE); // A6, 1.76 kHz
    const calm = renderRecipe(tone(93, { lowpassHz: 800 }), RATE);
    expect(momentaryMaxLufs(bright, RATE) - momentaryMaxLufs(calm, RATE)).toBeGreaterThan(6);
  });

  it("starts and ends in silence", () => {
    const [l] = renderRecipe(tone(60), RATE);
    expect(Math.abs(l[0])).toBe(0);
    expect(Math.abs(l[l.length - 1])).toBeLessThan(1e-6);
  });

  it("uses the same noise every time, and the same burst at every device rate", () => {
    expect(noiseSamples("pink", RATE)).toBe(noiseSamples("pink", RATE));
    const a = noiseSamples("white", 48000);
    const b = noiseSamples("white", 24000);
    expect(b[100]).toBeCloseTo(a[200], 9); // every other sample of the 48 kHz draw
    const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
    for (const c of ["white", "pink", "brown"] as const) {
      expect(rms(noiseSamples(c, RATE)), c).toBeGreaterThan(0.05);
      expect(rms(noiseSamples(c, RATE)), c).toBeLessThan(1);
    }
  });

  it("builds biquads that pass DC through a low-pass and block it in a band-pass", () => {
    const lp = biquad("lowpass", 1000, Math.SQRT1_2, RATE);
    expect((lp.b0 + lp.b1 + lp.b2) / (1 + lp.a1 + lp.a2)).toBeCloseTo(1, 9);
    const bp = biquad("bandpass", 1000, 1, RATE);
    expect(bp.b0 + bp.b1 + bp.b2).toBeCloseTo(0, 9);
  });

  it("tunes A4 to 440 Hz", () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(81, 0)).toBeCloseTo(880, 9);
    expect(midiToHz(69, 5)).toBeCloseTo(440 * 2 ** (5 / 1200), 9);
  });
});

describe("loudness (BS.1770)", () => {
  it("reads a full-scale 997 Hz sine in one channel as -3.01 LUFS", () => {
    const n = RATE;
    const left = new Float32Array(n);
    for (let i = 0; i < n; i += 1) left[i] = Math.sin((2 * Math.PI * 997 * i) / RATE);
    expect(momentaryMaxLufs([left, new Float32Array(n)], RATE)).toBeCloseTo(-3.01, 1);
  });

  it("weights 1 kHz about +0.7 dB, 4 kHz about +4 dB and 30 Hz down", () => {
    expect(kWeightDb(1000)).toBeCloseTo(0.69, 1);
    expect(kWeightDb(4000)).toBeGreaterThan(3);
    expect(kWeightDb(30)).toBeLessThan(-1);
  });

  it("reads a short sound lower over 3 s (short-term, how MUSIC's cues are measured) than over 400 ms", () => {
    const burst = renderRecipe(tone(69), RATE);
    expect(momentaryMaxLufs(burst, RATE) - shortTermMaxLufs(burst, RATE)).toBeGreaterThan(5);
  });

  it("measures silence as minus infinity", () => {
    expect(momentaryMaxLufs([new Float32Array(1000)], RATE)).toBe(Number.NEGATIVE_INFINITY);
  });
});
