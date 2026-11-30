/**
 * Every effect of every land as a Recipe (docs/plans/specs/audio-music-sfx.md section 1.7, with the critique's
 * required changes). `sfxFor(event, ctx)` is pure and deterministic: the same event, land, calm, variant, count and
 * cast always give the same recipe (no Math.random: nothing is variable-ratio).
 *
 *   tap       the land's material, a very soft click                                <= 80 ms   -38 LUFS-M
 *   page      a material swish and one tiny land note                              <= 250 ms  -36
 *   travel    a low whoosh (under 500 Hz) and the destination's motif head, which waits 0.5 s for the old
 *             land's music to fade (critique L3)                                   <= 1.2 s   -30
 *   pickup    a material lift (filter rising)                                       <= 150 ms  -34
 *   snap      a material touch and one land note pitched by the count: pieces 1-5 climb the count scale, 6-10 the
 *             octave above, every note equally loud (critique M15)                 <= 300 ms  -30
 *   return    a material slide and a soft short downward step                       <= 300 ms  -34
 *   correct   a rising major triad in the land's timbre, 90 ms apart               <= 600 ms  -26
 *   tryAgain  two soft sine notes a step apart, rising: a curious "hmm?", 6 dB under correct, never a buzzer
 *                                                                                    <= 450 ms  -32
 *   celebrate the land's pre-rendered celebration cue (MUSIC)                       <= 2.5 s
 *   reward    the land's pre-rendered reward cue (MUSIC)                            <= 3.5 s
 *   guide     the guide's sting (stings.ts)                                         <= 700 ms  -28
 *
 * Every level is set by measurement: audio/sfx/levels.ts holds the trims scripts/sfx/make-stings.ts measured so
 * each effect peaks 1.5 LU under its ceiling; the round-robin variant moves it by at most 1 dB either way.
 *
 * Calm mode: tap, page and pickup are silent; everything else is 6 dB softer and low-passed at 2.5 kHz; correct is
 * two notes; celebrate plays the calm correct instead of its cue; reward plays its cue 6 dB down and low-passed.
 * Reading lands (Word Waterfall, Alphabet Orchard, Storybook Town): every touch sound is low-passed at 3 kHz, away
 * from the fricatives a phoneme lesson depends on (critique H5); the engine adds the rest (no tone over a line).
 * Everything else is low-passed at 8 kHz (critique M6).
 */
import type { SfxEvent } from "../soundIds";
import { MATERIALS } from "./materials";
import { degreeMidi, SFX_PALETTES } from "./palettes";
import { LEVELS } from "./levels";
import { type Sting, STINGS } from "./stings";
import { TIMBRES } from "./timbres";
import type { Envelope, LandSfxPalette, NoiseLayer, Recipe, SfxContext, SfxLayer, ToneLayer } from "./types";

/** Each event's ceiling: its momentary loudest at the effects level 1 (LUFS), spec 1.7. */
export const SFX_CEILING_LUFS: Readonly<Record<Exclude<SfxEvent, "celebrate" | "reward">, number>> = {
  tap: -38, page: -36, travel: -30, pickup: -34, snap: -30, return: -34, correct: -26, tryAgain: -32, guide: -28,
};
/** Each event's longest length, release included (seconds), spec 1.7. */
export const SFX_MAX_SEC: Readonly<Record<SfxEvent, number>> = {
  tap: 0.08, page: 0.25, travel: 1.2, pickup: 0.15, snap: 0.3, return: 0.3, correct: 0.6, tryAgain: 0.45,
  celebrate: 2.5, reward: 3.5, guide: 0.7,
};
/** Where levels.ts puts each effect: this far under its ceiling, so the variants' +1 dB stays inside it. */
export const AIM_UNDER_CEILING_DB = 1.5;

export const CALM_DB = -6;
/**
 * Calm try-again's own extra trim (dB). The calm low-pass takes less off try-again's warm hum than off correct's
 * brighter triad, so with CALM_DB alone calm try-again sat only 3.4-4.4 LU under calm correct; spec 1.7 asks for
 * at least 6 in every mode (audio review 2026-11-29).
 */
export const CALM_TRY_AGAIN_EXTRA_DB = -3;
export const CALM_LOWPASS_HZ = 2500;
export const READING_LOWPASS_HZ = 3000;
/** A reading land's material centres are at most this (Hz), so their skirts stay out of the 4-8 kHz fricative band. */
const READING_MATERIAL_HZ = 1800;
/** Every other effect: nothing above 8 kHz (critique M6: no hiss at the top of the band, where cheap speakers rasp). */
export const TOP_LOWPASS_HZ = 8000;

export const VARIANT_DB = [0, 1, -1] as const;
const VARIANT_CENTS = [0, 5, -5] as const;
const VARIANT_SEMITONES = [0, 2, -2] as const; // one scale step for tap, pickup and return

const TOUCH: readonly SfxEvent[] = ["tap", "page", "pickup", "snap", "return"];

/** A noise layer of a material. */
function material(p: LandSfxPalette, at: number, env: Envelope, gainDb: number, sweep?: { from: number; to: number; time: number }, shift = 0): NoiseLayer {
  const m = MATERIALS[p.material];
  const centre = p.reading ? Math.min(m.hz, READING_MATERIAL_HZ) : m.hz; // a reading land's materials sit low (critique H5)
  const ratio = 2 ** (shift / 12);
  const hz = centre * ratio * (sweep?.from ?? 1);
  return {
    kind: "noise",
    at,
    color: m.color,
    filter: { type: m.type, hz, q: m.q, ...(sweep ? { toHz: centre * ratio * sweep.to, time: sweep.time } : {}) },
    env,
    gainDb: gainDb + m.dbOffset,
  };
}

function tone(p: LandSfxPalette, at: number, midi: number, duration: number, gainDb: number, extra: Partial<ToneLayer> = {}): ToneLayer {
  return { kind: "tone", at, timbre: p.timbre, midi, duration, gainDb, ...extra };
}

/** The layers of each event before levels, variants and calm. Returns null where the event makes no sound. */
function design(event: SfxEvent, p: LandSfxPalette, ctx: SfxContext): SfxLayer[] | null {
  const step = VARIANT_SEMITONES[ctx.variant];
  switch (event) {
    case "tap":
      return [material(p, 0, { attack: 0.003, hold: 0, decay: 0.045, sustain: 0, release: 0.012 }, -20, undefined, step)];
    case "pickup":
      return [material(p, 0, { attack: 0.01, hold: 0.01, decay: 0.09, sustain: 0, release: 0.02 }, -18, { from: 0.7, to: 1.35, time: 0.1 }, step)];
    case "page":
      return [
        material(p, 0, { attack: 0.03, hold: 0, decay: 0.14, sustain: 0, release: 0.03 }, -18, { from: 0.6, to: 1.4, time: 0.15 }),
        tone(p, 0.06, degreeMidi(p, 7), 0.05, -24),
      ];
    case "snap": {
      const count = Math.max(1, Math.floor(ctx.count ?? 1));
      const degree = (count - 1) % 10; // 1-5 the lower octave, 6-10 the upper: the ten-frame's two rows
      return [
        material(p, 0, { attack: 0.003, hold: 0, decay: 0.05, sustain: 0, release: 0.012 }, -24, { from: 1.2, to: 0.8, time: 0.05 }),
        tone(p, 0.004, degreeMidi(p, degree), 0.12, -14),
      ];
    }
    case "return": {
      const from = 2 + Math.sign(step); // one scale step higher or lower for the variants
      return [
        material(p, 0, { attack: 0.006, hold: 0, decay: 0.15, sustain: 0, release: 0.02 }, -22, { from: 1, to: 0.6, time: 0.16 }, step),
        { kind: "tone", at: 0.01, timbre: "hum", midi: degreeMidi(p, from), glide: { toMidi: degreeMidi(p, from - 2), time: 0.16 }, duration: 0.16, gainDb: -18 },
      ];
    }
    case "travel": {
      const c = p.travelColour;
      const layers: SfxLayer[] = [
        { kind: "noise", at: 0, color: "pink", filter: { type: "bandpass", hz: c.lowHz, q: 1.2, toHz: c.highHz, time: 0.55 }, env: { attack: 0.25, hold: 0.1, decay: 0.6, sustain: 0, release: 0.1 }, gainDb: -10 },
      ];
      if (!p.reading) layers.push({ kind: "noise", at: 0.05, color: "white", filter: { type: "bandpass", hz: 5500, q: 1.2 }, env: { attack: 0.3, hold: 0, decay: 0.45, sustain: 0, release: 0.1 }, gainDb: -34 });
      const head = p.arrival.slice(0, 4);
      head.forEach((semi, i) => {
        const last = i === head.length - 1;
        layers.push(tone(p, 0.5 + i * 0.13, p.tonicMidi + semi, last ? 0.2 : 0.1, last ? -18 : -20));
      });
      return layers;
    }
    case "correct": {
      const [a, b, c] = p.correct.map((s) => p.tonicMidi + 12 + s);
      if (ctx.calm) return [tone(p, 0, a, 0.12, -14), tone(p, 0.12, c, 0.22, -14)];
      return [tone(p, 0, a, 0.1, -14), tone(p, 0.09, b, 0.1, -14), tone(p, 0.18, c, 0.22, -13)];
    }
    case "tryAgain": {
      const [a, b] = p.tryAgain.map((s) => p.tonicMidi + s);
      return [
        { kind: "tone", at: 0, timbre: "hum", midi: a, duration: 0.14, gainDb: -16 },
        { kind: "tone", at: 0.16, timbre: "hum", midi: b, duration: 0.18, gainDb: -16 },
      ];
    }
    case "celebrate":
      if (ctx.calm) return design("correct", p, ctx); // the calm correct, not the cue
      return [{ kind: "cue", at: 0, cue: "celebrate", gainDb: 0 }];
    case "reward":
      return [{ kind: "cue", at: 0, cue: "reward", gainDb: 0 }];
    case "guide": {
      const sting = ctx.cast ? STINGS[ctx.cast] : undefined;
      return sting ? stingLayers(sting) : null;
    }
  }
}

/** A sting's layers: its notes, and the breathy sweep of a whoosh, swish or zip. Input: the sting. */
export function stingLayers(sting: Sting): SfxLayer[] {
  const layers: SfxLayer[] = sting.notes.map((n) => ({
    kind: "tone",
    at: n.at,
    timbre: sting.timbre,
    midi: n.midi,
    duration: n.dur,
    gainDb: sting.gainDb,
    ...(n.glideTo !== undefined ? { glide: { toMidi: n.glideTo, time: Math.min(0.08, n.dur * 0.6) } } : {}),
  }));
  if (sting.sweep) {
    layers.push({
      kind: "noise",
      at: 0,
      color: "pink",
      filter: { type: "bandpass", hz: 500, q: 1.1, toHz: 2400, time: 0.25 },
      env: { attack: 0.06, hold: 0, decay: 0.2, sustain: 0, release: 0.03 },
      gainDb: sting.gainDb - 8,
    });
  }
  return layers;
}

/** When a layer has fully released (seconds after the event starts). Cue layers count their event's longest length. */
function layerEnd(layer: SfxLayer, event: SfxEvent): number {
  if (layer.kind === "tone") {
    const t = TIMBRES[layer.timbre];
    return layer.at + Math.max(layer.duration, t.attack + 0.002) + Math.max(0.01, t.release);
  }
  if (layer.kind === "noise") {
    const e = layer.env;
    return layer.at + Math.max(0.003, e.attack) + e.hold + e.decay + Math.max(0.01, e.release);
  }
  return layer.at + SFX_MAX_SEC[event];
}

/** The level trim levels.ts measured for an event in a land (snap: per count-scale degree). */
function trimDb(event: SfxEvent, ctx: SfxContext): number {
  const levels = LEVELS[ctx.land];
  if (!levels) return 0;
  if (event === "snap") return levels.snap[(Math.max(1, Math.floor(ctx.count ?? 1)) - 1) % 10] ?? 0;
  if (event === "celebrate" && ctx.calm) return levels.correct;
  if (event === "tap" || event === "pickup" || event === "return") return levels[event][ctx.variant]; // per variant: its filter moves a step
  const v = levels[event as keyof typeof levels];
  return typeof v === "number" ? v : 0;
}

/**
 * The recipe of an effect, with every level, variant and calm rule applied. Inputs: the event and its context.
 * Returns null where the event makes no sound (calm taps, lifts and page turns; a guide with no sting). Pure.
 */
export function sfxFor(event: SfxEvent, ctx: SfxContext): Recipe | null {
  const p = SFX_PALETTES[ctx.land];
  if (!p) return null;
  if (ctx.calm && (event === "tap" || event === "page" || event === "pickup")) return null;
  const designed = design(event, p, ctx);
  if (!designed) return null;
  const guideLand = event === "guide" && ctx.cast ? STINGS[ctx.cast]?.land : undefined;
  const levelCtx = guideLand ? { ...ctx, land: guideLand } : ctx;
  const calmDb = ctx.calm ? CALM_DB + (event === "tryAgain" ? CALM_TRY_AGAIN_EXTRA_DB : 0) : 0;
  const shift = (event === "guide" ? 0 : trimDb(event, levelCtx)) + VARIANT_DB[ctx.variant] + calmDb;
  const cents = VARIANT_CENTS[ctx.variant];
  const layers = designed.map((layer): SfxLayer => {
    if (layer.kind === "tone") return { ...layer, gainDb: layer.gainDb + shift, ...(cents ? { cents } : {}) };
    return { ...layer, gainDb: layer.gainDb + shift };
  });
  let lowpassHz = TOP_LOWPASS_HZ;
  if (ctx.calm) lowpassHz = CALM_LOWPASS_HZ;
  else if (p.reading && TOUCH.includes(event)) lowpassHz = READING_LOWPASS_HZ;
  const lengthSec = Math.max(...layers.map((l) => layerEnd(l, event)));
  const pan = event === "guide" || event === "travel" ? 0 : Math.max(-0.4, Math.min(0.4, ctx.pan ?? 0));
  return { event, layers, lengthSec: Math.round(lengthSec * 1000) / 1000, lowpassHz, pan };
}
