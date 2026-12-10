/**
 * The mix's arithmetic, kept pure so it can be tested over every setting: decibels and gains, what each screen
 * plays and how loud, how deep everything ducks under a voice, the land-to-land dip crossfade and the voice-first
 * invariant. Design: docs/plans/specs/audio-music-sfx.md sections 1.1, 1.4 and 1.5, with the changes the
 * 2026-11-29 critique required (H3 effects and cues inside the guarantee, H5 reading lands, M1 the measured
 * narration level, M9 the limiter's make-up gain, M12 a steadier duck in activities).
 *
 * Nothing here has been heard. Tyler must listen (spec section 4.4).
 */
import type { SfxEvent } from "./soundIds";
import narrationLevels from "./narrationLevels.json";

/** Turn decibels into an amplitude factor (0 dB = 1). Very low levels count as silence. Input: dB. */
export function dbToGain(db: number): number {
  return db <= -120 ? 0 : 10 ** (db / 20); // the amplitude definition of the decibel
}

/** Turn an amplitude factor into decibels (silence is -Infinity). Input: a gain of 0 or more. */
export function gainToDb(gain: number): number {
  return gain <= 0 ? Number.NEGATIVE_INFINITY : 20 * Math.log10(gain); // the inverse of dbToGain
}

/** The power sum of several loudness values in LUFS (two equal sounds together are 3 LU louder). */
export function powerSumLufs(values: readonly number[]): number {
  const power = values.reduce((sum, v) => (Number.isFinite(v) ? sum + 10 ** (v / 10) : sum), 0); // add their energies
  return power > 0 ? 10 * Math.log10(power) : Number.NEGATIVE_INFINITY; // back to LUFS
}

/** What the files are mastered to, at level 1 (spec 3.2 step 5): the land mix, an area mix and the ambience. */
export const FILE_LUFS = { music: -24, area: -24.5, ambience: -30 } as const;

/** The level the whole mix is designed against: the narration target (scripts/narration/render.py TARGET_LUFS). */
export const NARRATION_REFERENCE_LUFS = -18;

/** The narration's level as best known (audio/narrationLevels.json: assumed until the sprite is measured). */
export const NARRATION_LUFS: number = narrationLevels.narrationLufs;

/**
 * How much the whole music and effects graph is turned down so it keeps its designed distance from a narration
 * that is quieter than -18 LUFS (critique M1). Input: the narration's LUFS. Returns 0 to -12 dB: never louder.
 */
export function narrationTrimDb(narrationLufs: number = NARRATION_LUFS): number {
  return Math.max(-12, Math.min(0, narrationLufs - NARRATION_REFERENCE_LUFS)); // a quieter voice pulls everything down with it
}

/**
 * Each effect's loudest moment at effects level 1 (spec 1.7: momentary max, cues short-term max). Celebrate uses
 * the louder of the spec's two numbers (-22, critique M3) so the invariant covers the worst case.
 */
export const EFFECT_LOUDNESS: Readonly<Record<SfxEvent, number>> = {
  tap: -38, page: -36, travel: -30, pickup: -34, snap: -30, return: -34,
  correct: -26, tryAgain: -32, celebrate: -22, reward: -23, guide: -28,
};

/** Effects made of touch sounds (they stay a little audible under a voice); every other effect is tonal or a cue. */
export const TOUCH_EVENTS: readonly SfxEvent[] = ["tap", "pickup", "snap", "return"];

/** True for effects that carry a tune or a cue: they duck deeper under a voice and are kept off reading lines. */
export function isTonal(event: SfxEvent): boolean {
  return !TOUCH_EVENTS.includes(event); // page, travel, correct, tryAgain, celebrate, reward and guide
}

/**
 * Effects with no pitched note, the only ones allowed while a line is spoken in a reading land (critique H5: the
 * target sounds of phoneme work must not meet a tone). Everything else waits for no one and is simply skipped.
 */
export const NOISE_ONLY_EVENTS: readonly SfxEvent[] = ["tap", "pickup"];

/**
 * How long a line asked for right after an effect waits for that effect's main energy, in ms (critique H3:
 * sequence, do not overlap). The praise after a correct answer starts 300 ms after the commit (spec 1.5); the
 * hint after a try-again likewise; a guide's sting is waited out in full (its own length, at most 700 ms); the
 * next question after a reward waits for the reward's opening phrase. Tails that are still ringing duck under the
 * voice (DUCK_DB.tonal).
 */
export const SPEECH_WAITS_MS: Readonly<Record<SfxEvent, number>> = {
  tap: 0, page: 0, travel: 0, pickup: 0, snap: 0, return: 0,
  correct: 300, tryAgain: 300, celebrate: 450, reward: 1200, guide: 700,
};

/** Where the child is, as far as the mix cares. */
export type MixKind = "silent" | "quiet" | "world" | "land" | "activity" | "reading";

/** What a screen plays and how loud, before the grown-up's levels (spec 1.1, with H5 for reading lands). */
export interface SceneMix {
  /** The bed and motif's trim in dB, or null when no music plays. */
  musicDb: number | null;
  /** Which motif plays over the bed: the land's tune, the area's, or none. */
  motif: "land" | "area" | null;
  /** The motif's breathing: 1 = this loop plays the motif, 0 = it rests (repeats). */
  motifPattern: readonly (0 | 1)[];
  /** The ambience's trim in dB, or null when no ambience plays. */
  ambienceDb: number | null;
  /** A low-pass on the ambience (reading activities keep it under the fricatives' band), or null for none. */
  ambienceLowpassHz: number | null;
}

const ASIDE_DB = -3; // journal, My Jungle and a story moment over the map: the scene goes on, a little lower
const CALM_DB = -6; // calm mode: bed and ambience lower, no motif
const ACTIVITY_DB = -6; // the activity trim: music and ambience under the task
const READING_LOWPASS_HZ = 2500; // reading activities: ambience kept below 2.5 kHz (critique H5)

/**
 * What a screen plays. Inputs: the kind of screen, calm mode, and whether a journal, My Jungle or a story moment
 * is laid over it (aside). Returns the SceneMix. The motif breathes 2 loops on, 1 off on a land page and 1 on,
 * 1 off on the World map and in an activity; calm mode has no motif anywhere; reading activities play ambience
 * only, low-passed, with no motif at all (critique H5).
 */
export function sceneMix(kind: MixKind, opts: { calm: boolean; aside?: boolean }): SceneMix {
  const { calm } = opts;
  const aside = opts.aside ? ASIDE_DB : 0; // the aside trim, when something is laid over the scene
  const none: SceneMix = { musicDb: null, motif: null, motifPattern: [0], ambienceDb: null, ambienceLowpassHz: null };
  switch (kind) {
    case "silent": // the name screens: the microphone may be on
    case "quiet": // the grown-ups' screens: effects only
      return none;
    case "world":
      return calm
        ? { ...none, musicDb: CALM_DB + aside, ambienceDb: CALM_DB + aside }
        : { musicDb: aside, motif: "land", motifPattern: [1, 0], ambienceDb: aside, ambienceLowpassHz: null };
    case "land":
      return calm
        ? { ...none, musicDb: CALM_DB + aside, ambienceDb: CALM_DB + aside }
        : { musicDb: aside, motif: "land", motifPattern: [1, 1, 0], ambienceDb: aside, ambienceLowpassHz: null };
    case "activity":
      return calm
        ? { ...none, ambienceDb: -8 }
        : { musicDb: ACTIVITY_DB, motif: "area", motifPattern: [1, 0], ambienceDb: ACTIVITY_DB, ambienceLowpassHz: null };
    case "reading":
      return { ...none, ambienceDb: calm ? -10 : ACTIVITY_DB, ambienceLowpassHz: READING_LOWPASS_HZ };
  }
}

/** How deep each bus ducks under a voice, in dB, and how fast it comes back. */
export interface DuckDepths {
  music: number;
  ambience: number;
  /** The speech pocket: a peaking cut at 2 kHz on the music while it is ducked. */
  pocket: number;
  /** Touch effects (tap, pickup, snap, return): a tap during speech still answers the child. */
  touch: number;
  /** Tonal effects and cues: kept well under the voice when they must overlap it. */
  tonal: number;
  /** The release's time constant in seconds (95% back after about three of them). */
  releaseTc: number;
}

/** The duck's attack time constant (s): about 120 ms to 95%, before the sprite's first syllable. */
export const DUCK_ATTACK_TC = 0.04;
/** The duck holds this long (s) after a line ends, so "Welcome back," + the name + the rest stay one duck. */
export const DUCK_HOLD_S = 0.3;

/**
 * The duck for a screen. Inputs: the screen kind and whether the device's own voice is speaking (its level is
 * unknown, so it ducks 4 dB deeper: critique M1). Returns the depths. In activities the music sits steady under
 * the task (the -6 dB activity trim) and ducks a shallower 9 dB with a slow release (time constant 0.5 s, about
 * 1.5 s back) so it does not pump on every line (critique M12).
 */
export function duckDepths(kind: MixKind, deviceVoice = false): DuckDepths {
  const extra = deviceVoice ? -narrationLevels.deviceVoiceExtraDuckDb : 0; // the device voice: deeper
  const inActivity = kind === "activity" || kind === "reading";
  return {
    music: (kind === "activity" ? -9 : -12) + extra,
    ambience: (kind === "reading" ? -14 : -10) + extra,
    pocket: -3,
    touch: -8,
    tonal: -14,
    releaseTc: inActivity ? 0.5 : 0.25,
  };
}

/** A cue ducks the music this much while it plays (spec 1.5). */
export const CUE_MUSIC_DUCK_DB = -6;

/** The safety limiter on the master (spec 2.1). */
export const LIMITER = { thresholdDb: -3, kneeDb: 0, ratio: 20, attack: 0.003, release: 0.25 } as const;

/**
 * The make-up gain a DynamicsCompressorNode adds to everything it passes (W3C Web Audio: (1 / fullRangeGain)^0.6,
 * where fullRangeGain is the hard-knee curve at 0 dBFS). Inputs: threshold (dB) and ratio. Returns dB (+1.71 dB
 * for -3 dB and 20:1). The mixer follows the limiter with the opposite gain, so a sound under the threshold leaves
 * exactly as loud as it went in (critique M9).
 */
export function compressorMakeupDb(thresholdDb: number = LIMITER.thresholdDb, ratio: number = LIMITER.ratio): number {
  const fullRangeDb = thresholdDb + (0 - thresholdDb) / ratio; // the compression curve at 0 dBFS (above the threshold)
  return -fullRangeDb * 0.6; // (1 / fullRangeGain)^0.6 in decibels
}

/** The dip crossfade between two lands' scenes (spec 1.4): the old fades fast, the new enters later. */
export const DIP = { outTc: 0.3, inDelay: 0.5, inTc: 0.5 } as const;

/**
 * The two scenes' gains t seconds into a land change. Input: t in seconds. Returns the outgoing and the incoming
 * gain (0..1). Two keys are never both above -12 dB at the same moment (mixMath.test.ts).
 */
export function dipGains(t: number): { old: number; next: number } {
  const old = Math.exp(-Math.max(0, t) / DIP.outTc); // setTargetAtTime toward 0
  const next = t < DIP.inDelay ? 0 : 1 - Math.exp(-(t - DIP.inDelay) / DIP.inTc); // setTargetAtTime toward 1, later
  return { old, next };
}

/** The grown-up's settings as the mix sees them. */
export interface MixLevels {
  music: number; // the music and nature sounds level, 0..1 (0 = off)
  effects: number; // the effects level, 0..1 (0 = off)
}

/**
 * The voice's distance above everything else while a line is spoken, in LU. Inputs: the screen, calm mode and
 * aside, the levels, whether the device voice speaks, an effect that may sound during the line (null for none),
 * the files' measured loudness (the manifest's; defaults are the mastering targets) and the narration's level.
 * Music and ambience take their screen trims and ducks, the effect its momentary loudest at the effects level and
 * its duck; everything takes the narration trim. Returns voice LUFS minus the power sum of the rest.
 */
export function voiceMarginLu(args: {
  kind: MixKind;
  calm: boolean;
  aside?: boolean;
  levels: MixLevels;
  deviceVoice?: boolean;
  effect?: SfxEvent | null;
  musicLufs?: number;
  ambienceLufs?: number;
  narrationLufs?: number;
}): number {
  const narration = args.narrationLufs ?? NARRATION_LUFS;
  const trim = narrationTrimDb(narration); // the whole graph follows a quiet narration down
  const mix = sceneMix(args.kind, { calm: args.calm, aside: args.aside });
  const duck = duckDepths(args.kind, args.deviceVoice);
  const terms: number[] = [];
  const musicLevelDb = gainToDb(args.levels.music); // -Infinity when off
  if (mix.musicDb !== null) terms.push((args.musicLufs ?? FILE_LUFS.music) + musicLevelDb + mix.musicDb + duck.music + trim);
  if (mix.ambienceDb !== null) terms.push((args.ambienceLufs ?? FILE_LUFS.ambience) + musicLevelDb + mix.ambienceDb + duck.ambience + trim);
  if (args.effect) {
    const effectDuck = isTonal(args.effect) ? duck.tonal : duck.touch;
    terms.push(EFFECT_LOUDNESS[args.effect] + gainToDb(args.levels.effects) + effectDuck + trim);
  }
  // The device voice's level is unknown: it is treated as 4 dB quieter than the sprite (and ducks 4 dB deeper).
  const voice = args.deviceVoice ? narration - narrationLevels.deviceVoiceExtraDuckDb : narration;
  return voice - powerSumLufs(terms);
}

/**
 * The effects that may sound while a line is spoken on a screen (the rest are waited out: SPEECH_WAITS_MS).
 * Touch effects anywhere a child can touch pieces; the page and travel sounds on the maps (travel starts while a
 * signpost's host is still talking); cues that ring on into the next line. Reading lands allow only noise.
 */
export function effectsDuringSpeech(kind: MixKind): readonly SfxEvent[] {
  if (kind === "reading") return NOISE_ONLY_EVENTS;
  if (kind === "activity") return ["tap", "pickup", "snap", "return", "celebrate", "reward"];
  return ["tap", "page", "travel"];
}
