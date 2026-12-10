/**
 * The sound effects' types (docs/plans/specs/audio-music-sfx.md section 6.2, SFX's package). The engine
 * (audio/soundEngine.ts) asks `sfxFor(event, ctx)` for a Recipe, plain data, and plays it with `playRecipe`;
 * tests and the preview script render the same Recipe with `renderRecipe` (audio/sfx/render.ts). Both renderers
 * read one compiled plan (audio/sfx/plan.ts), so what is measured offline is what plays.
 *
 * Changes from the spec's 6.2, all additive: ToneLayer `cents` (the round-robin detune), the "hum" timbre (the
 * soft sine of try-again), and LandSfxPalette `correct`, `tryAgain` and `reading` (critique M3 and H5).
 */
import type { CastId } from "../../game/characters/types";
import type { CueId, SfxEvent, SoundLandId } from "../soundIds";

/** What the engine knows when it asks for an effect. */
export interface SfxContext {
  land: SoundLandId; // the palette: the scene's land; for travel, the destination; for guide, the guide's own land
  calm: boolean;
  variant: 0 | 1 | 2; // round-robin per event, from the engine
  count?: number; // snap: pieces of that kind placed after the drop (1-based)
  pan?: number; // -0.4..0.4, from the piece's x position
  cast?: CastId; // guide: whose sting
}

export type TimbreId =
  | "marimba" | "xylophone" | "kalimba" | "glass" | "chime" | "bell" | "musicBox" | "celesta"
  | "flute" | "woodFlute" | "pluck" | "harp" | "softPiano" | "steelPluck" | "vibes" | "drop" | "wood"
  | "hum";

export type MaterialId =
  | "paper" | "leaf" | "bubble" | "breeze" | "sand" | "snow" | "grass" | "ice" | "sparkle"
  | "drip" | "wood" | "petal" | "pebble" | "splash";

/** Seconds; sustain is a level 0..1 (0 = the decay falls all the way and the release starts at once). */
export interface Envelope { attack: number; hold: number; decay: number; sustain: number; release: number }

export interface ToneLayer {
  kind: "tone";
  at: number; // seconds after the event starts
  timbre: TimbreId;
  midi: number; // pitch; must be in the land's scale unless free
  free?: boolean; // a sound-like pitch (drops, bubbles), never a tonal answer
  glide?: { toMidi: number; time: number };
  cents?: number; // the round-robin detune, +-5 cents
  duration: number; // seconds before the release starts
  gainDb: number; // the layer's peak in dBFS, before the bus
}
export interface NoiseLayer {
  kind: "noise";
  at: number;
  color: "white" | "pink" | "brown";
  filter: { type: "lowpass" | "bandpass" | "highpass"; hz: number; q: number; toHz?: number; time?: number };
  env: Envelope;
  gainDb: number;
}
export interface CueLayer { kind: "cue"; at: number; cue: CueId; gainDb: number }
export type SfxLayer = ToneLayer | NoiseLayer | CueLayer;

export interface Recipe {
  event: SfxEvent;
  layers: readonly SfxLayer[];
  lengthSec: number; // when the last layer has fully released (a cue layer: the spec's longest cue)
  lowpassHz?: number; // whole-recipe tone control (calm mode)
  pan: number;
}

export interface LandSfxPalette {
  land: SoundLandId;
  tonicMidi: number; // = the land's music sheet tonicMidi (scripts/music/sheets)
  countScale: readonly number[]; // five rising semitone offsets from the tonic (section 1.7)
  timbre: TimbreId;
  material: MaterialId;
  travelColour: { lowHz: number; highHz: number };
  arrival: readonly number[]; // = the land's motif head (scripts/music/sheets motif.head)
  /** The correct-answer figure: a rising major triad from the count scale (Dorian lands use the relative major's). */
  correct: readonly [number, number, number];
  /** The try-again figure: two count-scale notes a small step apart, rising (a curious "hmm?"). */
  tryAgain: readonly [number, number];
  /** A reading land (phoneme work): every touch sound stays below 3 kHz, away from the fricatives (critique H5). */
  reading: boolean;
}

export interface VoiceHandle { endsAt: number; stop(at?: number): void }

// audio/sfx/effects.ts exports sfxFor, playRecipe and SFX_PALETTES; renderRecipe lives in audio/sfx/render.ts so the
// pure reference renderer stays out of the lazy chunk children download.
export type SfxFor = (event: SfxEvent, ctx: SfxContext) => Recipe | null; // pure, deterministic; null = silent here
export type PlayRecipe = (
  ac: BaseAudioContext, out: AudioNode, recipe: Recipe, when: number,
  cues: Partial<Record<CueId, AudioBuffer>>,
) => VoiceHandle; // Web Audio realtime renderer
export type RenderRecipe = (recipe: Recipe, sampleRate: number) => Float32Array[]; // pure reference renderer (cue layers render silent)
