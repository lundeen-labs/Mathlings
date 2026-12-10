/**
 * The synth's instruments (docs/plans/specs/audio-music-sfx.md section 3.1): each is a few sine partials, each with
 * its own level and decay (T60, the time it takes to fall 60 dB), plus optional breath noise, vibrato or tremolo.
 * Only sine oscillators are used, so the Web Audio graph (synth.ts) and the reference renderer (render.ts) make the
 * same waveform from the same plan (plan.ts). Partials above PARTIAL_CEILING_HZ are dropped (critique M6: nothing
 * near the top of the band, where cheap speakers rasp and resampling images).
 *
 * Plucked and struck sounds (pluck, harp, steelPluck, softPiano) get their "low-pass sweep" from upper partials
 * that die faster than the fundamental, which is what a closing filter does to a plucked string.
 */
import type { TimbreId } from "./types";

export interface Partial {
  ratio: number; // frequency over the note's
  db: number; // level relative to the fundamental
  t60: number; // seconds to fall 60 dB
}

export interface Timbre {
  partials: readonly Partial[]; // at most 4 (one oscillator each)
  attack: number; // seconds, at least 3 ms
  release: number; // seconds, at least 10 ms
  breath?: { db: number; ratio: number; q: number; decay: number }; // band-passed noise at ratio x the note
  vibrato?: { hz: number; cents: number };
  tremolo?: { hz: number; depth: number }; // depth 0..1 of the gain
}

/** No partial sounds above this (Hz). */
export const PARTIAL_CEILING_HZ = 9000;

export const TIMBRES: Readonly<Record<TimbreId, Timbre>> = {
  marimba: { partials: [{ ratio: 1, db: 0, t60: 0.55 }, { ratio: 4, db: -14, t60: 0.14 }, { ratio: 10, db: -28, t60: 0.05 }], attack: 0.004, release: 0.03 },
  xylophone: { partials: [{ ratio: 1, db: 0, t60: 0.35 }, { ratio: 3, db: -11, t60: 0.12 }, { ratio: 6, db: -24, t60: 0.05 }], attack: 0.003, release: 0.03 },
  kalimba: { partials: [{ ratio: 1, db: 0, t60: 0.7 }, { ratio: 5.95, db: -20, t60: 0.08 }], attack: 0.003, release: 0.04 },
  glass: { partials: [{ ratio: 1, db: 0, t60: 1.8 }, { ratio: 2, db: -10, t60: 1.2 }, { ratio: 3, db: -20, t60: 0.8 }], attack: 0.03, release: 0.08, vibrato: { hz: 4.5, cents: 6 } },
  chime: { partials: [{ ratio: 1, db: 0, t60: 1.4 }, { ratio: 2.76, db: -9, t60: 0.7 }, { ratio: 5.4, db: -18, t60: 0.3 }], attack: 0.003, release: 0.06 },
  bell: { partials: [{ ratio: 1, db: 0, t60: 1.8 }, { ratio: 2.76, db: -7, t60: 0.9 }, { ratio: 5.4, db: -15, t60: 0.4 }], attack: 0.004, release: 0.08 },
  musicBox: { partials: [{ ratio: 1, db: 0, t60: 0.6 }, { ratio: 3, db: -12, t60: 0.25 }, { ratio: 4.2, db: -19, t60: 0.15 }], attack: 0.003, release: 0.04 },
  celesta: { partials: [{ ratio: 1, db: 0, t60: 0.8 }, { ratio: 3, db: -15, t60: 0.2 }, { ratio: 4.2, db: -22, t60: 0.12 }], attack: 0.003, release: 0.05 },
  flute: { partials: [{ ratio: 1, db: 0, t60: 3 }, { ratio: 2, db: -15, t60: 3 }, { ratio: 3, db: -25, t60: 2 }], attack: 0.04, release: 0.06, breath: { db: -26, ratio: 2, q: 2.5, decay: 0.08 } },
  woodFlute: { partials: [{ ratio: 1, db: 0, t60: 2.4 }, { ratio: 2, db: -9, t60: 2 }, { ratio: 3, db: -20, t60: 1.5 }], attack: 0.03, release: 0.06, breath: { db: -22, ratio: 1.5, q: 2, decay: 0.1 } },
  pluck: { partials: [{ ratio: 1, db: 0, t60: 0.6 }, { ratio: 2, db: -6, t60: 0.35 }, { ratio: 3, db: -13, t60: 0.2 }, { ratio: 4, db: -19, t60: 0.12 }], attack: 0.003, release: 0.03 },
  harp: { partials: [{ ratio: 1, db: 0, t60: 1.2 }, { ratio: 2, db: -8, t60: 0.6 }, { ratio: 3, db: -16, t60: 0.35 }, { ratio: 4, db: -24, t60: 0.2 }], attack: 0.004, release: 0.05 },
  softPiano: { partials: [{ ratio: 1, db: 0, t60: 1.1 }, { ratio: 2, db: -7, t60: 0.6 }, { ratio: 3, db: -15, t60: 0.4 }, { ratio: 4, db: -21, t60: 0.25 }], attack: 0.004, release: 0.06, breath: { db: -30, ratio: 3, q: 0.8, decay: 0.02 } },
  steelPluck: { partials: [{ ratio: 1, db: 0, t60: 0.9 }, { ratio: 2, db: -5, t60: 0.5 }, { ratio: 3, db: -11, t60: 0.3 }, { ratio: 5, db: -19, t60: 0.15 }], attack: 0.003, release: 0.04 },
  vibes: { partials: [{ ratio: 1, db: 0, t60: 1.5 }, { ratio: 4, db: -13, t60: 0.5 }], attack: 0.004, release: 0.06, tremolo: { hz: 5.2, depth: 0.25 } },
  drop: { partials: [{ ratio: 1, db: 0, t60: 0.3 }, { ratio: 2, db: -12, t60: 0.14 }, { ratio: 3, db: -24, t60: 0.07 }], attack: 0.003, release: 0.03 },
  wood: { partials: [{ ratio: 1, db: 0, t60: 0.1 }, { ratio: 2.8, db: -14, t60: 0.04 }], attack: 0.004, release: 0.02 }, // soft pitched wood, never a block
  hum: { partials: [{ ratio: 1, db: 0, t60: 2.5 }, { ratio: 2, db: -16, t60: 1.5 }], attack: 0.03, release: 0.08 }, // try-again: a soft rising "hmm?"
};
