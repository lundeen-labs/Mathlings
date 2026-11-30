/**
 * Each land's effect palette (docs/plans/specs/audio-music-sfx.md section 1.7, SFX). The tonic and the motif head
 * ("arrival") are the land's music sheet's (scripts/music/sheets/<land>.json, which moved several keys and heads
 * after the critique, M2); palettes.test.ts reads the sheets and fails when the two drift apart.
 *
 * The count scale is the land's major pentatonic on its tonic; Dorian lands use the minor pentatonic
 * [0,3,5,7,10] and the Mixolydian canyon [0,2,4,7,10]. Every step is in the land's music scale, so every effect is
 * consonant with what is playing.
 *
 * correct: a rising major triad from the count scale (critique M3: "1-3-5" on a minor pentatonic is a quartal
 * stack and sounds minor; the Dorian lands play the relative major's triad, 3-7-10, so success sounds bright in
 * every land). tryAgain: two count-scale notes a step apart, rising.
 *
 * Neighbours on the World map (WORLD_PATHS) never share a timbre or a material (palettes.test.ts). Changes from the
 * spec's table: the World plays the flute (its music's lead since the critique, so it no longer shares a music box
 * with Space), the Wetlands play "drop" (raindrop plinks; the critique moved its lead off the Reef's vibraphone).
 */
import type { SoundLandId } from "../soundIds";
import type { LandSfxPalette, MaterialId, TimbreId } from "./types";

const MAJOR_PENTATONIC = [0, 2, 4, 7, 9] as const;
const MINOR_PENTATONIC = [0, 3, 5, 7, 10] as const; // inside Dorian
const MIXOLYDIAN_PENTATONIC = [0, 2, 4, 7, 10] as const; // inside Mixolydian

const READING_LANDS: readonly SoundLandId[] = ["waterfall", "orchard", "town"];

/** One land's palette. Inputs: the land, its sheet's tonic and motif head, its count scale, timbre, material and travel band. */
function palette(
  land: SoundLandId,
  tonicMidi: number,
  arrival: readonly number[],
  countScale: readonly number[],
  timbre: TimbreId,
  material: MaterialId,
  lowHz: number,
  highHz: number,
): LandSfxPalette {
  const minor = countScale === MINOR_PENTATONIC;
  return {
    land,
    tonicMidi,
    countScale,
    timbre,
    material,
    travelColour: { lowHz, highHz },
    arrival,
    correct: minor ? [3, 7, 10] : [0, 4, 7], // a major triad either way (the relative major's in Dorian)
    tryAgain: minor ? [3, 5] : [2, 4], // a whole step up, inside the count scale
    reading: READING_LANDS.includes(land),
  };
}

// The travel band stays at or under 500 Hz (critique L3: 150-600 Hz reaches into the speech band, and a host is
// usually talking during a trip).
export const SFX_PALETTES: Readonly<Record<SoundLandId, LandSfxPalette>> = {
  world: palette("world", 60, [0, 4, 7, 9, 7], MAJOR_PENTATONIC, "flute", "paper", 180, 480),
  jungle: palette("jungle", 65, [7, 9, 12, 9, 7], MAJOR_PENTATONIC, "marimba", "leaf", 150, 450),
  reef: palette("reef", 62, [12, 9, 7, 9], MAJOR_PENTATONIC, "glass", "bubble", 120, 380),
  sky: palette("sky", 67, [7, 12, 14, 16], MAJOR_PENTATONIC, "chime", "breeze", 220, 500),
  desert: palette("desert", 69, [0, 3, 5, 7], MINOR_PENTATONIC, "woodFlute", "sand", 150, 450),
  mountains: palette("mountains", 63, [0, 2, 4, 7, 9], MAJOR_PENTATONIC, "bell", "snow", 120, 420),
  savanna: palette("savanna", 70, [4, 2, 0, 2, 4], MAJOR_PENTATONIC, "kalimba", "grass", 150, 450),
  polar: palette("polar", 71, [7, 4, 7, 12], MAJOR_PENTATONIC, "celesta", "ice", 200, 500),
  space: palette("space", 66, [4, 7, 9, 7, 4], MAJOR_PENTATONIC, "musicBox", "sparkle", 150, 450),
  waterfall: palette("waterfall", 64, [9, 7, 4, 7], MAJOR_PENTATONIC, "woodFlute", "drip", 150, 500),
  orchard: palette("orchard", 68, [0, 4, 2, 7], MAJOR_PENTATONIC, "pluck", "wood", 180, 500),
  town: palette("town", 61, [-5, 0, 2, 4], MAJOR_PENTATONIC, "softPiano", "paper", 180, 500),
  grove: palette("grove", 69, [7, 4, 0, 4, 7], MAJOR_PENTATONIC, "harp", "petal", 180, 500),
  canyon: palette("canyon", 67, [7, 10, 12, 7], MIXOLYDIAN_PENTATONIC, "steelPluck", "pebble", 150, 450),
  wetlands: palette("wetlands", 64, [7, 5, 3, 0], MINOR_PENTATONIC, "drop", "splash", 120, 420),
};

/**
 * A count-scale degree as a MIDI note. Inputs: the palette, a degree (0 = the tonic, 5 = the tonic an octave up,
 * negative goes down) and the octave of degree 0 (4 = the tonic as written, 60-71). Returns the MIDI note.
 */
export function degreeMidi(p: LandSfxPalette, degree: number, octave = 4): number {
  const n = p.countScale.length;
  const oct = Math.floor(degree / n);
  const step = degree - oct * n;
  return p.tonicMidi + 12 * (octave - 4 + oct) + p.countScale[step];
}
