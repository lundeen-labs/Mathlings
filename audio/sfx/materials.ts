/**
 * What each land is made of, as heard in its touch sounds (docs/plans/specs/audio-music-sfx.md section 1.7): a
 * coloured noise through one filter. Taps, lifts, snaps, slides home and page turns are all short shapes of the
 * land's material (recipes.ts). Every centre stays under 7 kHz (critique M6); a reading land's recipes add a
 * 3 kHz low-pass on top (critique H5). "wood" is a soft low knock (brown noise under 900 Hz), never a wood block
 * or a clave (critique M14: the clock-tick timbre).
 */
import type { MaterialId, NoiseLayer } from "./types";

export interface Material {
  color: NoiseLayer["color"];
  type: NoiseLayer["filter"]["type"];
  hz: number; // the filter's centre or corner
  q: number; // linear Q (0.707 = no resonance for lowpass and highpass)
  dbOffset: number; // a level hint, so bright and dull materials start near the same loudness (calibration does the rest)
}

export const MATERIALS: Readonly<Record<MaterialId, Material>> = {
  paper: { color: "pink", type: "bandpass", hz: 2600, q: 1.1, dbOffset: 0 },
  leaf: { color: "pink", type: "bandpass", hz: 2100, q: 1.4, dbOffset: 0 },
  bubble: { color: "pink", type: "bandpass", hz: 700, q: 4, dbOffset: 6 },
  breeze: { color: "pink", type: "bandpass", hz: 1400, q: 0.8, dbOffset: 0 },
  sand: { color: "pink", type: "bandpass", hz: 3200, q: 0.9, dbOffset: -4 }, // pink, at 3.2 kHz: a hush, not a tick (review 2026-11-29: 7% over 8 kHz)
  snow: { color: "pink", type: "lowpass", hz: 1700, q: 0.707, dbOffset: 0 },
  grass: { color: "pink", type: "bandpass", hz: 2800, q: 1.2, dbOffset: 0 },
  ice: { color: "white", type: "bandpass", hz: 4800, q: 3, dbOffset: -2 },
  sparkle: { color: "white", type: "bandpass", hz: 4000, q: 2.2, dbOffset: -4 }, // 4 kHz, not 6.2 (review 2026-11-29: space's tap was a 22 dB-crest click)
  drip: { color: "pink", type: "bandpass", hz: 1100, q: 5, dbOffset: 6 },
  wood: { color: "brown", type: "lowpass", hz: 850, q: 0.707, dbOffset: 4 },
  petal: { color: "pink", type: "bandpass", hz: 1800, q: 1.3, dbOffset: 0 },
  pebble: { color: "pink", type: "bandpass", hz: 1500, q: 3, dbOffset: 3 },
  splash: { color: "white", type: "bandpass", hz: 2400, q: 0.9, dbOffset: -2 },
};
