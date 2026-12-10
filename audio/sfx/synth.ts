/**
 * The realtime renderer: a Recipe as Web Audio nodes (docs/plans/specs/audio-music-sfx.md section 6.2). It plays
 * the same compiled plan as the reference renderer (render.ts): sine oscillators with scheduled gain ramps, the
 * seeded noise buffers through biquad filters, the land's cue buffers, then the whole-recipe low-pass and the
 * equal-power panner into `out` (the engine's effects bus).
 *
 * Every source has a scheduled stop; when the last one ends every node is disconnected, so nothing lingers. An
 * early stop fades the recipe out over 20 ms first, so it never clicks.
 */
import type { CueId } from "../soundIds";
import { compilePlan, type EnvPoint, lfoKey, type NoiseVoice, noiseSamples, type OscVoice, qParam, TONE_CONTROL_Q } from "./plan";
import type { PlayRecipe, Recipe, VoiceHandle } from "./types";

const STOP_FADE = 0.02; // seconds

const noiseBuffers = new WeakMap<BaseAudioContext, Map<NoiseVoice["color"], AudioBuffer>>();

/** One context's noise buffer of a colour, made once (the same seeded samples the reference renderer uses). */
function noiseBuffer(ac: BaseAudioContext, color: NoiseVoice["color"]): AudioBuffer {
  let byColor = noiseBuffers.get(ac);
  if (!byColor) {
    byColor = new Map();
    noiseBuffers.set(ac, byColor);
  }
  const cached = byColor.get(color);
  if (cached) return cached;
  const samples = noiseSamples(color, ac.sampleRate);
  const buffer = ac.createBuffer(1, samples.length, ac.sampleRate);
  buffer.getChannelData(0).set(samples);
  byColor.set(color, buffer);
  return buffer;
}

/** Schedule an envelope's points on a parameter, relative to `when`. */
function schedule(param: AudioParam, points: readonly EnvPoint[], when: number): void {
  param.value = 0;
  for (const p of points) {
    const t = when + p.t;
    if (p.ramp === "set") param.setValueAtTime(p.v, t);
    else if (p.ramp === "linear") param.linearRampToValueAtTime(p.v, t);
    else param.exponentialRampToValueAtTime(p.v, t);
  }
}

/** The LFOs of one recipe, shared by the partials of a tone layer: an oscillator and its depth, made once per key. */
type Lfos = Map<string, GainNode>;

/** A sine LFO's output (depth x sin(2 pi hz t) from `start`), made once per key and reused. Returns its depth node. */
function lfo(ac: BaseAudioContext, lfos: Lfos, key: string, hz: number, depth: number, start: number, stop: number, nodes: AudioNode[], sources: AudioScheduledSourceNode[]): GainNode {
  const made = lfos.get(key);
  if (made) return made;
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.value = hz;
  const amount = ac.createGain();
  amount.gain.value = depth;
  osc.connect(amount);
  osc.start(start);
  osc.stop(stop);
  nodes.push(osc, amount);
  sources.push(osc);
  lfos.set(key, amount);
  return amount;
}

function playOsc(ac: BaseAudioContext, bus: AudioNode, v: OscVoice, when: number, lfos: Lfos, nodes: AudioNode[], sources: AudioScheduledSourceNode[]): void {
  const start = when + v.start;
  const stop = when + v.stop;
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.value = v.hz; // Chromium runs a mid-block start at the intrinsic value (440 Hz by default) until the event: set it first
  osc.frequency.setValueAtTime(v.hz, start);
  if (v.glide) osc.frequency.exponentialRampToValueAtTime(v.glide.toHz, when + v.glide.end);
  const env = ac.createGain();
  schedule(env.gain, v.gain, when);
  osc.connect(env);
  let last: AudioNode = env;
  const tremKey = lfoKey("tremolo", v);
  if (v.tremolo && tremKey) {
    const trem = ac.createGain();
    trem.gain.value = 1 - v.tremolo.depth;
    env.connect(trem);
    lfo(ac, lfos, tremKey, v.tremolo.hz, v.tremolo.depth, start, stop, nodes, sources).connect(trem.gain);
    nodes.push(trem);
    last = trem;
  }
  const vibKey = lfoKey("vibrato", v);
  if (v.vibrato && vibKey) lfo(ac, lfos, vibKey, v.vibrato.hz, v.vibrato.cents, start, stop, nodes, sources).connect(osc.detune);
  last.connect(bus);
  osc.start(start);
  osc.stop(stop);
  nodes.push(osc, env);
  sources.push(osc);
}

function playNoise(ac: BaseAudioContext, bus: AudioNode, v: NoiseVoice, when: number, nodes: AudioNode[], sources: AudioScheduledSourceNode[]): void {
  const start = when + v.start;
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, v.color);
  const filter = ac.createBiquadFilter();
  filter.type = v.filter.type;
  filter.Q.value = qParam(v.filter.type, v.filter.q);
  filter.frequency.setValueAtTime(v.filter.hz, start);
  if (v.filter.toHz !== undefined && v.filter.end !== undefined) filter.frequency.exponentialRampToValueAtTime(v.filter.toHz, when + v.filter.end);
  const env = ac.createGain();
  schedule(env.gain, v.gain, when);
  src.connect(filter);
  filter.connect(env);
  env.connect(bus);
  src.start(start);
  src.stop(when + v.stop);
  nodes.push(src, filter, env);
  sources.push(src);
}

/**
 * Play a recipe. Inputs: the context, the node to play into, the recipe, the start time (context seconds) and the
 * land's decoded cues (a cue layer whose buffer is missing is skipped). Returns a handle with the end time and an
 * early stop.
 */
export const playRecipe: PlayRecipe = (ac, out, recipe: Recipe, when, cues: Partial<Record<CueId, AudioBuffer>>): VoiceHandle => {
  const plan = compilePlan(recipe);
  const nodes: AudioNode[] = [];
  const sources: AudioScheduledSourceNode[] = [];
  const bus = ac.createGain();
  nodes.push(bus);
  let tail: AudioNode = bus;
  if (plan.lowpassHz) {
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = plan.lowpassHz;
    lp.Q.value = qParam("lowpass", TONE_CONTROL_Q);
    tail.connect(lp);
    tail = lp;
    nodes.push(lp);
  }
  if (typeof ac.createStereoPanner === "function") {
    const panner = ac.createStereoPanner();
    panner.pan.value = plan.pan;
    tail.connect(panner);
    tail = panner;
    nodes.push(panner);
  }
  tail.connect(out);

  let endsAt = when + plan.lengthSec;
  const lfos: Lfos = new Map();
  for (const v of plan.voices) {
    if (v.kind === "osc") playOsc(ac, bus, v, when, lfos, nodes, sources);
    else if (v.kind === "noise") playNoise(ac, bus, v, when, nodes, sources);
    else {
      const buffer = cues[v.cue];
      if (!buffer) continue;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const g = ac.createGain();
      g.gain.value = v.gain;
      src.connect(g);
      g.connect(bus);
      src.start(when + v.start);
      nodes.push(src, g);
      sources.push(src);
      endsAt = Math.max(endsAt, when + v.start + buffer.duration);
    }
  }

  let ended = 0;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        // already disconnected
      }
    }
  };
  for (const s of sources) {
    s.onended = () => {
      ended += 1;
      if (ended >= sources.length) release();
    };
  }
  if (sources.length === 0) release();

  let stopped = false;
  const handle: VoiceHandle = {
    endsAt,
    stop(at?: number) {
      if (stopped || released) return;
      stopped = true;
      const t = Math.max(at ?? ac.currentTime, ac.currentTime);
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + STOP_FADE);
      for (const s of sources) {
        try {
          s.stop(t + STOP_FADE + 0.005);
        } catch {
          // a source that has not started yet still takes the earlier stop; one already stopped is fine
        }
      }
      handle.endsAt = Math.min(handle.endsAt, t + STOP_FADE + 0.005);
    },
  };
  return handle;
};
