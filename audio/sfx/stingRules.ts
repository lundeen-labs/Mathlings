/**
 * How a guide's sound word becomes its sting (docs/plans/specs/audio-music-sfx.md section 1.6, with the critique's
 * L4: rhythm in absolute milliseconds, registers that a phone speaker can play). scripts/sfx/make-stings.ts runs
 * these rules over every guide and writes audio/sfx/stings.ts; stings.test.ts runs them again and checks the table
 * has not drifted. Not in the runtime chunk.
 *
 * 1. Syllables become notes (at most 4).
 * 2. A long vowel or a hum (oo, ee, aa, mm, or a letter three times) makes its word's last note long.
 * 3. "!" lifts the last note two steps (one long note glides up one step instead, "Ooh!"); "." settles it on the
 *    tonic; a repeated word repeats its pitches ("Blink, blink!" = same, then up).
 * 4. Size becomes register: the guide's reader pitch (voice-credits.json target_hz, the same size rule as the
 *    cartoon voices) picks octave 4, 5 or 6 of the land's count scale.
 * 5. A word that names a sound picks the timbre: water words drip ("drop"), click and tap words are soft wood,
 *    bird words are a flute, whoosh, swish and zip add a short breathy sweep.
 * 6. Every note is in the land's count scale.
 */
import { degreeMidi } from "./palettes";
import type { LandSfxPalette, TimbreId } from "./types";

export interface StingNote { midi: number; at: number; dur: number; glideTo?: number }

export interface StingShape {
  timbre: TimbreId;
  notes: StingNote[];
  sweep: boolean;
}

export const SHORT_NOTE = 0.12; // seconds
export const LONG_NOTE = 0.22;
export const STING_MAX_SEC = 0.7; // the whole sting, release included
const STING_NOTES_MAX = 0.6; // the notes' span, leaving room for the release
const HIGHEST_MIDI = 93; // A6, about 1.76 kHz: a sting shifts down an octave rather than go higher

const WATER = ["plip", "plop", "splish", "splash", "bloop", "plunk", "drip"];
const WOOD = ["click", "clack", "tip", "tap", "tat", "rat", "rattle", "thump", "bump", "slap"];
const BIRD = ["tweet", "peep", "chip", "cheer", "coo", "tweedle", "chirr", "wheep", "kraa", "quack", "honk", "hoo", "awk"];
const SWEEP = ["whoosh", "swish", "zzzip", "zip"];

/** The words of a sound line, lower case (hyphens split words: "Hmm-hmm." is two). */
export function words(sound: string): string[] {
  return sound.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 0);
}

/** A word's syllables: vowel groups ("y" counts after the first letter), a silent final "e" dropped, at least 1. */
export function syllables(word: string): number {
  const groups = word.match(/[aeiou]+|(?<=.)y+/g)?.length ?? 0;
  const silentE = word.length > 2 && word.endsWith("e") && !word.endsWith("le") && !word.endsWith("ee") && groups > 1;
  return Math.max(1, groups - (silentE ? 1 : 0));
}

/** Whether a word is drawn out: a long vowel, a hum, or a letter three times in a row. */
export function isLong(word: string): boolean {
  return /oo|ee|aa|mm|(.)\1\1/.test(word);
}

/** The octave of a guide's sting from its reader's pitch (Hz): low animals 4, middle 5, small ones 6. */
export function stingOctave(targetHz: number): 4 | 5 | 6 {
  if (targetHz < 125) return 4;
  if (targetHz < 215) return 5;
  return 6;
}

function timbreFor(ws: readonly string[], land: TimbreId): { timbre: TimbreId; sweep: boolean } {
  const has = (list: readonly string[]) => ws.some((w) => list.includes(w));
  const sweep = has(SWEEP);
  if (has(WATER)) return { timbre: "drop", sweep };
  if (has(WOOD)) return { timbre: "wood", sweep };
  if (has(BIRD)) return { timbre: "flute", sweep };
  return { timbre: land, sweep };
}

/**
 * A sting's shape. Inputs: the sound word ("Plip, plop!"), the guide's land palette and its reader's pitch.
 * Returns the timbre, the notes (MIDI, onset and length in seconds) and whether a sweep is added. Pure.
 */
export function stingShape(sound: string, palette: LandSfxPalette, targetHz: number): StingShape {
  const ws = words(sound);
  const ending = sound.trim().slice(-1);
  // Degrees and lengths, word by word.
  const degrees: number[] = [];
  const longs: boolean[] = [];
  let start = 2;
  let previous: { word: string; degrees: number[] } | null = null;
  for (const w of ws) {
    const n = syllables(w);
    let ds: number[];
    if (previous && previous.word === w) ds = previous.degrees; // a repeated word repeats its pitches
    else {
      if (previous) start += 1; // each new word starts a step above the last
      ds = Array.from({ length: n }, (_, i) => start + i);
    }
    ds.forEach((d, i) => {
      degrees.push(d);
      longs.push(i === ds.length - 1 && isLong(w));
    });
    previous = { word: w, degrees: ds };
  }
  degrees.splice(4);
  longs.splice(4);
  if (degrees.length === 0) {
    degrees.push(2);
    longs.push(false);
  }
  const last = degrees.length - 1;
  let glideUp = false;
  if (ending === "!") {
    if (degrees.length === 1 && longs[0]) glideUp = true; // "Ooh!": one long note that rises
    else degrees[last] += 2;
  } else if (ending === ".") {
    const before = last > 0 ? degrees[last - 1] : degrees[last];
    degrees[last] = before >= 5 ? 5 : 0; // settle on the tonic at or below
  }
  // Lengths in seconds, squeezed to fit.
  let lengths: number[] = longs.map((l) => (l ? LONG_NOTE : SHORT_NOTE));
  const span = lengths.reduce((a, b) => a + b, 0);
  if (span > STING_NOTES_MAX) lengths = lengths.map((l) => (l * STING_NOTES_MAX) / span);
  const octave = stingOctave(targetHz);
  let midis = degrees.map((d) => degreeMidi(palette, d, octave));
  let glide = glideUp ? degreeMidi(palette, degrees[0] + 1, octave) : undefined;
  const top = Math.max(...midis, glide ?? 0);
  if (top > HIGHEST_MIDI) {
    midis = midis.map((m) => m - 12);
    if (glide !== undefined) glide -= 12;
  }
  const { timbre, sweep } = timbreFor(ws, palette.timbre);
  let at = 0;
  const notes: StingNote[] = midis.map((midi, i) => {
    const note: StingNote = { midi, at: Math.round(at * 1000) / 1000, dur: Math.round(lengths[i] * 1000) / 1000 };
    at += lengths[i];
    if (i === 0 && glide !== undefined) note.glideTo = glide;
    // Water words drip: every note glides a step up quickly, inside the scale.
    if (timbre === "drop" && note.glideTo === undefined) note.glideTo = degreeMidi(palette, degrees[i] + 1, octave) - (top > HIGHEST_MIDI ? 12 : 0);
    return note;
  });
  return { timbre, notes, sweep };
}
