/**
 * The reference renderer: a Recipe as stereo samples, from the same plan the Web Audio renderer plays
 * (plan.ts). Used by the tests (loudness, length, pitch, centroid) and by scripts/sfx/preview.ts (the WAVs and
 * spectrograms that are looked at). Cue layers render silent: MUSIC renders and measures the cues.
 * Not in the runtime chunk: nothing a child downloads imports it.
 */
import {
  biquad,
  compilePlan,
  envAt,
  glideAt,
  type NoiseVoice,
  noiseSamples,
  type OscVoice,
  panGains,
  type Plan,
  sweepAt,
  TONE_CONTROL_Q,
} from "./plan";
import type { RenderRecipe } from "./types";

const COEF_EVERY = 8; // a swept filter's coefficients are recomputed every 8 samples (Web Audio does it per sample)

function renderOsc(v: OscVoice, out: Float32Array, sr: number): void {
  const from = Math.max(0, Math.round(v.start * sr));
  const to = Math.min(out.length, Math.round(v.stop * sr));
  let phase = 0;
  for (let i = from; i < to; i += 1) {
    const t = i / sr;
    const local = t - v.start;
    let hz = glideAt(v, t);
    if (v.vibrato) hz *= 2 ** ((v.vibrato.cents * Math.sin(2 * Math.PI * v.vibrato.hz * local)) / 1200);
    let g = envAt(v.gain, t);
    if (v.tremolo) g *= 1 - v.tremolo.depth + v.tremolo.depth * Math.sin(2 * Math.PI * v.tremolo.hz * local);
    out[i] += g * Math.sin(phase);
    phase += (2 * Math.PI * hz) / sr;
    if (phase > 1e4) phase %= 2 * Math.PI;
  }
}

function renderNoise(v: NoiseVoice, out: Float32Array, sr: number): void {
  const from = Math.max(0, Math.round(v.start * sr));
  const to = Math.min(out.length, Math.round(v.stop * sr));
  const noise = noiseSamples(v.color, sr);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  let c = biquad(v.filter.type, v.filter.hz, v.filter.q, sr);
  for (let i = from; i < to; i += 1) {
    const t = i / sr;
    if (v.filter.toHz !== undefined && (i - from) % COEF_EVERY === 0) c = biquad(v.filter.type, sweepAt(v.filter, v.start, t), v.filter.q, sr);
    const k = i - from;
    const x = k < noise.length ? noise[k] : 0;
    const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] += envAt(v.gain, t) * y;
  }
}

/** A plan as stereo samples. Inputs: the plan and the sample rate. Returns [left, right]. */
export function renderPlan(plan: Plan, sampleRate: number): Float32Array[] {
  const n = Math.ceil((plan.lengthSec + 0.02) * sampleRate);
  const mono = new Float32Array(n);
  for (const v of plan.voices) {
    if (v.kind === "osc") renderOsc(v, mono, sampleRate);
    else if (v.kind === "noise") renderNoise(v, mono, sampleRate);
  }
  if (plan.lowpassHz) {
    const c = biquad("lowpass", plan.lowpassHz, TONE_CONTROL_Q, sampleRate);
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < n; i += 1) {
      const x = mono[i];
      const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      mono[i] = y;
    }
  }
  const [gl, gr] = panGains(plan.pan);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    left[i] = mono[i] * gl;
    right[i] = mono[i] * gr;
  }
  return [left, right];
}

/** A recipe as stereo samples (cue layers silent). Pure. */
export const renderRecipe: RenderRecipe = (recipe, sampleRate) => renderPlan(compilePlan(recipe), sampleRate);
