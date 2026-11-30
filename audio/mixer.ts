/**
 * The mixer: the buses every sound runs through, and the automation that moves them (docs/plans/specs/
 * audio-music-sfx.md section 2.1). One graph on the one shared AudioContext:
 *
 *   land scenes' music groups -> musicLevel -> musicDuck -> speech pocket (peaking 2 kHz) -> musicLow (high-pass) --+
 *   land scenes' ambience     -> ambLevel   -> ambDuck   -> ambTone (low-pass) ------------+
 *   touch effects -> touchDuck --+                                                         |
 *   tonal effects and cues -> tonalDuck --+-> sfxLevel ---------------------------------------+-> master
 *   the child's name clip -> voice (gain 1) ------------------------------------------------+
 *   master (the game's master volume, fades) -> limiter -> make-up compensation -> speakers
 *
 * The narration sprite and the device voice play outside the graph (Howler's HTML5 audio, speechSynthesis);
 * their start and end move the duck. Levels: music = the grown-up's music level x the screen's trim x the
 * narration trim x idleness; ambience follows the music switch and level; effects = the effects level x the
 * narration trim. The limiter's make-up gain is cancelled by the gain after it (critique M9).
 */
import {
  compressorMakeupDb,
  CUE_MUSIC_DUCK_DB,
  dbToGain,
  DUCK_ATTACK_TC,
  DUCK_HOLD_S,
  duckDepths,
  LIMITER,
  type MixKind,
  narrationTrimDb,
  type SceneMix,
} from "./mixMath";

/** Move a parameter toward a value from `at` on, with a time constant (s): an exponential approach, never a click. */
export function rampTo(param: AudioParam, value: number, timeConstant: number, at: number): void {
  at = Math.max(0, at); // a moment before the context began (a boundary minus a lead) is "now"; never negative
  param.cancelScheduledValues(at);
  param.setValueAtTime(param.value, at);
  param.setTargetAtTime(value, at, Math.max(0.001, timeConstant));
}

/**
 * The music's high-pass: open (20 Hz) on the maps; 150 Hz under an activity's task, so the bed's bass stays out
 * from under the guides' low voices (Newton speaks around 165 Hz; critique M12).
 */
export const MUSIC_HIGHPASS_HZ = { open: 20, activity: 150 } as const;

export interface MixerLevels {
  music: number; // 0..1, 0 = off
  effects: number; // 0..1, 0 = off
}

export class Mixer {
  readonly music: GainNode; // where each land scene's music group connects
  readonly ambience: GainNode; // where each land scene's ambience connects
  readonly touch: GainNode; // tap, pickup, snap, return
  readonly tonal: GainNode; // every other effect, and the cues
  readonly voice: GainNode; // the child's name clip
  readonly master: GainNode;
  readonly musicOut: AudioNode; // after the music duck (the probe reads it)
  readonly sfxOut: GainNode; // the effects bus (the probe reads it)
  readonly output: AudioNode; // after the limiter and its compensation

  private readonly musicDuck: GainNode;
  private readonly pocket: BiquadFilterNode;
  private readonly musicLow: BiquadFilterNode;
  private readonly ambDuck: GainNode;
  private readonly ambTone: BiquadFilterNode;
  private readonly touchDuck: GainNode;
  private readonly tonalDuck: GainNode;

  private levels: MixerLevels = { music: 0, effects: 0 };
  private mix: SceneMix = { musicDb: null, motif: null, motifPattern: [0], ambienceDb: null, ambienceLowpassHz: null };
  private kind: MixKind = "silent";
  private idle: "active" | "bedOff" | "allOff" = "active";
  private speaking = false;
  private deviceVoice = false;
  private cue = false;
  private masterVolume = 0;
  private masterFade = 1;

  constructor(private readonly ctx: AudioContext, private readonly narrationTrim: number = narrationTrimDb()) {
    const gain = (value: number) => {
      const node = ctx.createGain();
      node.gain.value = value;
      return node;
    };
    this.music = gain(0);
    this.musicDuck = gain(1);
    this.pocket = ctx.createBiquadFilter();
    this.pocket.type = "peaking";
    this.pocket.frequency.value = 2000;
    this.pocket.Q.value = 0.9;
    this.pocket.gain.value = 0;
    this.musicLow = ctx.createBiquadFilter(); // in activities the bed keeps clear of the voices' fundamentals
    this.musicLow.type = "highpass";
    this.musicLow.frequency.value = MUSIC_HIGHPASS_HZ.open;
    this.musicLow.Q.value = 0.707;
    this.ambience = gain(0);
    this.ambDuck = gain(1);
    this.ambTone = ctx.createBiquadFilter();
    this.ambTone.type = "lowpass";
    this.ambTone.frequency.value = 20000;
    this.ambTone.Q.value = 0.707;
    this.touch = gain(1);
    this.touchDuck = this.touch;
    this.tonal = gain(1);
    this.tonalDuck = this.tonal;
    this.sfxOut = gain(0);
    this.voice = gain(1);
    this.master = gain(0);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = LIMITER.thresholdDb;
    limiter.knee.value = LIMITER.kneeDb;
    limiter.ratio.value = LIMITER.ratio;
    limiter.attack.value = LIMITER.attack;
    limiter.release.value = LIMITER.release;
    const compensation = gain(dbToGain(-compressorMakeupDb())); // undo the compressor's automatic make-up gain

    this.music.connect(this.musicDuck).connect(this.pocket).connect(this.musicLow).connect(this.master);
    this.musicOut = this.musicLow;
    this.ambience.connect(this.ambDuck).connect(this.ambTone).connect(this.master);
    this.touchDuck.connect(this.sfxOut);
    this.tonalDuck.connect(this.sfxOut);
    this.sfxOut.connect(this.master);
    this.voice.connect(this.master);
    this.master.connect(limiter).connect(compensation).connect(ctx.destination);
    this.output = compensation;
  }

  private now(): number {
    return this.ctx.currentTime;
  }

  /** The grown-up's levels. Input: music and effects, 0..1. Applied over 0.1 s. */
  setLevels(levels: MixerLevels): void {
    this.levels = levels;
    this.applyLevels(0.05);
  }

  /** The game's master volume (audio/volume.ts), 0..1. Applied over 50 ms. */
  setMasterVolume(volume: number): void {
    this.masterVolume = volume;
    rampTo(this.master.gain, this.masterVolume * this.masterFade, 0.02, this.now());
  }

  /** Fade the master toward a share of the volume (1 = the volume, 0 = silent) with a time constant (s). */
  fadeMaster(share: number, timeConstant: number): void {
    this.masterFade = share;
    rampTo(this.master.gain, this.masterVolume * share, timeConstant, this.now());
  }

  /** What the screen plays. Inputs: its mix, its kind (for the duck) and how fast to move (time constant, s). */
  setScene(mix: SceneMix, kind: MixKind, timeConstant = 0.5): void {
    this.mix = mix;
    this.kind = kind;
    this.applyLevels(timeConstant);
    const lowpass = mix.ambienceLowpassHz ?? 20000;
    rampTo(this.ambTone.frequency, lowpass, 0.1, this.now());
    const highpass = kind === "activity" ? MUSIC_HIGHPASS_HZ.activity : MUSIC_HIGHPASS_HZ.open;
    rampTo(this.musicLow.frequency, highpass, 0.3, this.now()); // eased in, so the bass thins without a step
    if (this.speaking) this.applyDuck(0); // a new screen mid-line: its own duck depths
  }

  /** How idle the child is: the bed and motif fade at 3 minutes, everything at 8 (spec 1.1). */
  setIdle(stage: "active" | "bedOff" | "allOff"): void {
    if (stage === this.idle) return;
    const restoring = stage === "active";
    this.idle = stage;
    this.applyLevels(restoring ? 2 / 3 : 4 / 3); // about 2 s back, about 4 s away (three time constants)
  }

  /** The music and ambience bus gains for the current state. */
  musicGain(): number {
    if (this.mix.musicDb === null || this.idle !== "active") return 0;
    return this.levels.music * dbToGain(this.mix.musicDb + this.narrationTrim);
  }

  ambienceGain(): number {
    if (this.mix.ambienceDb === null || this.idle === "allOff") return 0;
    return this.levels.music * dbToGain(this.mix.ambienceDb + this.narrationTrim);
  }

  effectsGain(): number {
    return this.levels.effects * dbToGain(this.narrationTrim);
  }

  private applyLevels(timeConstant: number): void {
    const at = this.now();
    rampTo(this.music.gain, this.musicGain(), timeConstant, at);
    rampTo(this.ambience.gain, this.ambienceGain(), timeConstant, at);
    rampTo(this.sfxOut.gain, this.effectsGain(), 0.03, at);
  }

  /**
   * A line is being spoken, or no longer. Inputs: whether any line is held, whether the device voice is among
   * them, and how many seconds until the line actually starts (it may wait for an effect, critique H3): the music
   * and ambience duck at once, the effects only from then, so the sound a line waits for is not itself ducked.
   * A release waits DUCK_HOLD_S, then comes back with the screen's release time.
   */
  duck(active: boolean, deviceVoice: boolean, effectsDelayS = 0): void {
    const changed = active !== this.speaking || deviceVoice !== this.deviceVoice;
    this.speaking = active;
    this.deviceVoice = deviceVoice;
    if (changed || active) this.applyDuck(effectsDelayS);
  }

  /** A cue is playing: the music steps 6 dB aside for it (spec 1.5). Input: whether one plays. */
  cueDuck(active: boolean): void {
    if (active === this.cue) return;
    this.cue = active;
    this.applyDuck(0);
  }

  /** Whether a line is being spoken (the duck is down). */
  isDucked(): boolean {
    return this.speaking;
  }

  private applyDuck(effectsDelayS: number): void {
    const depths = duckDepths(this.kind, this.deviceVoice);
    const cueDb = this.cue ? CUE_MUSIC_DUCK_DB : 0;
    const now = this.now();
    if (this.speaking) {
      rampTo(this.musicDuck.gain, dbToGain(depths.music + cueDb), DUCK_ATTACK_TC, now);
      rampTo(this.pocket.gain, depths.pocket, DUCK_ATTACK_TC, now);
      rampTo(this.ambDuck.gain, dbToGain(depths.ambience), DUCK_ATTACK_TC, now);
      const effectsAt = now + Math.max(0, effectsDelayS);
      rampTo(this.touchDuck.gain, dbToGain(depths.touch), DUCK_ATTACK_TC, effectsAt);
      rampTo(this.tonalDuck.gain, dbToGain(depths.tonal), DUCK_ATTACK_TC, effectsAt);
      return;
    }
    const at = now + DUCK_HOLD_S; // hold, then release
    rampTo(this.musicDuck.gain, dbToGain(cueDb), depths.releaseTc, at);
    rampTo(this.pocket.gain, 0, depths.releaseTc, at);
    rampTo(this.ambDuck.gain, 1, depths.releaseTc, at);
    rampTo(this.touchDuck.gain, 1, depths.releaseTc, at);
    rampTo(this.tonalDuck.gain, 1, depths.releaseTc, at);
  }
}
