/**
 * A Recipe compiled into the few primitives both renderers play: sine partials with gain envelopes (and an
 * optional glide, vibrato or tremolo), filtered noise bursts, and cue buffers. synth.ts turns a plan into Web Audio
 * nodes; render.ts into samples with the same formulas (W3C Web Audio: linear and exponential ramps, the biquad
 * filters, the equal-power stereo panner), so what the tests and the preview measure is what a child hears.
 *
 * Envelopes are point lists: "set" jumps, "linear" and "exp" ramp from the previous point (exactly
 * linearRampToValueAtTime and exponentialRampToValueAtTime). Every envelope starts and ends at 0, attacks in at
 * least 3 ms and releases in at least 10 ms, so nothing clicks.
 */
import type { CueId } from "../soundIds";
import { TIMBRES, PARTIAL_CEILING_HZ } from "./timbres";
import type { Envelope, NoiseLayer, Recipe, ToneLayer } from "./types";

export interface EnvPoint { t: number; v: number; ramp: "set" | "linear" | "exp" }

export interface OscVoice {
  kind: "osc";
  start: number; // seconds after the event starts
  stop: number;
  hz: number;
  glide?: { toHz: number; end: number };
  vibrato?: { hz: number; cents: number };
  tremolo?: { hz: number; depth: number };
  gain: readonly EnvPoint[];
}
export interface NoiseVoice {
  kind: "noise";
  start: number;
  stop: number;
  color: NoiseLayer["color"];
  filter: { type: NoiseLayer["filter"]["type"]; hz: number; q: number; toHz?: number; end?: number };
  gain: readonly EnvPoint[];
}
export interface CueVoice { kind: "cue"; start: number; cue: CueId; gain: number }
export type Voice = OscVoice | NoiseVoice | CueVoice;

export interface Plan {
  voices: readonly Voice[];
  lowpassHz?: number;
  pan: number;
  lengthSec: number;
}

/** The quietest level an exponential ramp heads for (-100 dB): it cannot reach 0. */
const FLOOR = 1e-5;

export const dbToGain = (db: number): number => 10 ** (db / 20);
export const midiToHz = (midi: number, cents = 0): number => 440 * 2 ** ((midi - 69 + cents / 100) / 12);

/** A layer's or partial's envelope from an attack, a decay towards a level, and a release. Returns the points and the end time. */
function envelope(at: number, peak: number, env: Envelope): EnvPoint[] {
  const a = Math.max(0.003, env.attack);
  const r = Math.max(0.01, env.release);
  const points: EnvPoint[] = [{ t: at, v: 0, ramp: "set" }, { t: at + a, v: peak, ramp: "linear" }];
  let t = at + a;
  if (env.hold > 0) {
    t += env.hold;
    points.push({ t, v: peak, ramp: "linear" });
  }
  if (env.decay > 0) {
    t += env.decay;
    points.push({ t, v: Math.max(FLOOR, peak * Math.max(env.sustain, 1e-3)), ramp: "exp" });
  }
  points.push({ t: t + r, v: 0, ramp: "linear" });
  return points;
}

/** A tone layer's voices: one per partial under the ceiling, plus its breath noise. */
function toneVoices(layer: ToneLayer): Voice[] {
  const timbre = TIMBRES[layer.timbre];
  const hz = midiToHz(layer.midi, layer.cents ?? 0);
  const toHz = layer.glide ? midiToHz(layer.glide.toMidi, layer.cents ?? 0) : undefined;
  const a = Math.max(0.003, timbre.attack);
  const dur = Math.max(layer.duration, a + 0.002);
  const decay = dur - a;
  const peak = dbToGain(layer.gainDb);
  const voices: Voice[] = [];
  for (const p of timbre.partials) {
    const top = Math.max(hz, toHz ?? 0) * p.ratio;
    if (top > PARTIAL_CEILING_HZ) continue;
    const level = peak * dbToGain(p.db);
    const sustain = 10 ** ((-3 * decay) / p.t60); // where the 60 dB decay has got to when the release starts
    const gain = envelope(layer.at, level, { attack: a, hold: 0, decay, sustain, release: timbre.release });
    voices.push({
      kind: "osc",
      start: layer.at,
      stop: gain[gain.length - 1].t + 0.005,
      hz: hz * p.ratio,
      ...(toHz !== undefined && layer.glide ? { glide: { toHz: toHz * p.ratio, end: layer.at + layer.glide.time } } : {}),
      ...(timbre.vibrato ? { vibrato: timbre.vibrato } : {}),
      ...(timbre.tremolo ? { tremolo: timbre.tremolo } : {}),
      gain,
    });
  }
  if (timbre.breath) {
    const b = timbre.breath;
    const gain = envelope(layer.at, peak * dbToGain(b.db), { attack: a, hold: 0, decay: b.decay, sustain: 0, release: 0.02 });
    voices.push({
      kind: "noise",
      start: layer.at,
      stop: gain[gain.length - 1].t + 0.005,
      color: "white",
      filter: { type: "bandpass", hz: Math.min(PARTIAL_CEILING_HZ, hz * b.ratio), q: b.q },
      gain,
    });
  }
  return voices;
}

function noiseVoice(layer: NoiseLayer): NoiseVoice {
  const gain = envelope(layer.at, dbToGain(layer.gainDb), layer.env);
  const f = layer.filter;
  return {
    kind: "noise",
    start: layer.at,
    stop: gain[gain.length - 1].t + 0.005,
    color: layer.color,
    filter: {
      type: f.type,
      hz: f.hz,
      q: f.q,
      ...(f.toHz !== undefined && f.time !== undefined ? { toHz: f.toHz, end: layer.at + f.time } : {}),
    },
    gain,
  };
}

/** Compile a recipe. Input: the recipe. Returns its plan. Pure. */
export function compilePlan(recipe: Recipe): Plan {
  const voices: Voice[] = [];
  for (const layer of recipe.layers) {
    if (layer.kind === "tone") voices.push(...toneVoices(layer));
    else if (layer.kind === "noise") voices.push(noiseVoice(layer));
    else voices.push({ kind: "cue", start: layer.at, cue: layer.cue, gain: dbToGain(layer.gainDb) });
  }
  const ends = voices.map((v) => (v.kind === "cue" ? 0 : v.stop));
  return {
    voices,
    ...(recipe.lowpassHz ? { lowpassHz: recipe.lowpassHz } : {}),
    pan: recipe.pan,
    lengthSec: Math.max(recipe.lengthSec, ...ends),
  };
}

/** An envelope's value at time t (W3C automation: linear and exponential ramps from the previous point). */
export function envAt(points: readonly EnvPoint[], t: number): number {
  if (t < points[0].t) return 0;
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i];
    if (t >= p.t) continue;
    const q = points[i - 1];
    if (p.ramp === "set") return q.v;
    const span = p.t - q.t;
    const u = span > 0 ? (t - q.t) / span : 1;
    if (p.ramp === "linear") return q.v + (p.v - q.v) * u;
    return q.v * (p.v / q.v) ** u;
  }
  return points[points.length - 1].v;
}

/** The key of a voice's LFO: the partials of one tone layer share one vibrato and one tremolo oscillator. */
export function lfoKey(kind: "vibrato" | "tremolo", v: OscVoice): string | null {
  const m = kind === "vibrato" ? v.vibrato : v.tremolo;
  if (!m) return null;
  return `${kind}|${v.start}|${m.hz}|${"cents" in m ? m.cents : m.depth}`;
}

/** How many oscillators a plan starts: one per partial, plus one per distinct vibrato or tremolo LFO. */
export function oscillatorCount(plan: Plan): number {
  const lfos = new Set<string>();
  let n = 0;
  for (const v of plan.voices) {
    if (v.kind !== "osc") continue;
    n += 1;
    for (const kind of ["vibrato", "tremolo"] as const) {
      const key = lfoKey(kind, v);
      if (key) lfos.add(key);
    }
  }
  return n + lfos.size;
}

/* ---------- deterministic noise (no Math.random: the same buffer every time, in both renderers) ---------- */

/** Seconds of noise a buffer holds; no noise layer lasts longer (recipes.test.ts). */
export const NOISE_SECONDS = 1.5;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const noiseCache = new Map<string, Float32Array>();

/** The rate the noise is drawn at: every device rate plays the same burst, resampled (so loudness does not depend on it). */
const NOISE_RATE = 48000;

function drawNoise(color: NoiseLayer["color"]): Float32Array {
  const n = Math.round(NOISE_SECONDS * NOISE_RATE);
  const out = new Float32Array(n);
  const rand = mulberry32(color === "white" ? 1 : color === "pink" ? 2 : 3);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let brown = 0;
  for (let i = 0; i < n; i += 1) {
    const w = rand() * 2 - 1;
    if (color === "white") out[i] = w;
    else if (color === "pink") {
      b0 = 0.99765 * b0 + w * 0.099046; // Paul Kellet's economy pink filter
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      out[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    } else {
      brown = (brown + 0.02 * w) / 1.02;
      out[i] = brown * 6;
    }
  }
  return out;
}

/**
 * One colour of noise at a sample rate, NOISE_SECONDS long: drawn once at 48 kHz from a seeded generator, then
 * resampled (linear interpolation; every noise layer is filtered under 8 kHz) to the rate asked for. Inputs: the
 * colour and the rate. Returns the same samples every call (cached).
 */
export function noiseSamples(color: NoiseLayer["color"], sampleRate: number): Float32Array {
  const key = `${color}@${sampleRate}`;
  const cached = noiseCache.get(key);
  if (cached) return cached;
  const base = sampleRate === NOISE_RATE ? null : noiseSamples(color, NOISE_RATE);
  let out: Float32Array;
  if (!base) out = drawNoise(color);
  else {
    out = new Float32Array(Math.round(NOISE_SECONDS * sampleRate));
    const ratio = NOISE_RATE / sampleRate;
    for (let i = 0; i < out.length; i += 1) {
      const x = i * ratio;
      const j = Math.floor(x);
      const f = x - j;
      out[i] = (base[j] ?? 0) * (1 - f) + (base[j + 1] ?? 0) * f;
    }
  }
  noiseCache.set(key, out);
  return out;
}

/* ---------- the W3C biquad (Audio EQ Cookbook, with Web Audio's Q conventions) ---------- */

export interface Biquad { b0: number; b1: number; b2: number; a1: number; a2: number }

/**
 * A biquad's normalised coefficients. Inputs: the type, the frequency (Hz), the linear Q and the sample rate.
 * Web Audio reads Q in dB for lowpass and highpass; synth.ts converts the linear Q with qParam(), so both agree.
 */
export function biquad(type: NoiseLayer["filter"]["type"], hz: number, q: number, sampleRate: number): Biquad {
  const f = Math.min(Math.max(hz, 10), sampleRate / 2 - 1);
  const w0 = (2 * Math.PI * f) / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  const a0 = 1 + alpha;
  let b0: number;
  let b1: number;
  let b2: number;
  if (type === "lowpass") {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = (1 - cos) / 2;
  } else if (type === "highpass") {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = (1 + cos) / 2;
  } else {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cos) / a0, a2: (1 - alpha) / a0 };
}

/** The value for a BiquadFilterNode's Q from a linear Q (dB for lowpass and highpass, as Web Audio reads it). */
export function qParam(type: NoiseLayer["filter"]["type"], q: number): number {
  return type === "bandpass" ? q : 20 * Math.log10(q);
}

/** The whole-recipe low-pass (calm mode, reading lands): Butterworth. */
export const TONE_CONTROL_Q = Math.SQRT1_2;

/** A filter sweep's frequency at time t (an exponential ramp from hz at start to toHz at end). */
export function sweepAt(f: NoiseVoice["filter"], start: number, t: number): number {
  if (f.toHz === undefined || f.end === undefined || t <= start) return f.hz;
  if (t >= f.end) return f.toHz;
  return f.hz * (f.toHz / f.hz) ** ((t - start) / (f.end - start));
}

/** A glide's frequency at time t (an exponential ramp, like the noise sweep). */
export function glideAt(v: OscVoice, t: number): number {
  if (!v.glide || t <= v.start) return v.hz;
  if (t >= v.glide.end) return v.glide.toHz;
  return v.hz * (v.glide.toHz / v.hz) ** ((t - v.start) / (v.glide.end - v.start));
}

/** The equal-power gains of a StereoPannerNode for a mono input. Input: pan -1..1. Returns [left, right]. */
export function panGains(pan: number): [number, number] {
  const x = (Math.max(-1, Math.min(1, pan)) + 1) / 2;
  return [Math.cos((x * Math.PI) / 2), Math.sin((x * Math.PI) / 2)];
}
