/**
 * The grown-up's recording of the child's name: how it is tidied and how it is heard
 * (design: `docs/product/expansion-plan.md` §3, option D "a grown-up records the name once").
 *
 * The recorded bytes are stored exactly as the microphone produced them (8 to 20 KB of Opus or AAC);
 * nothing is re-encoded. At play time the clip is decoded to PCM, the silence before and after the
 * name is cut, the loudest sample is raised or lowered to -1.5 dBFS so every grown-up's recording
 * sits at the same level, and it plays through the game's one master volume (`audio/volume.ts`).
 *
 * `speakName` is the whole chain the narration uses for the name's slot: the recording first, else
 * the device's own voice restricted to voices that run on this device (a remote voice would send the
 * name off the device), else nothing at all, in which case the speech bubble still shows the name.
 *
 * The name and the clip are child data: nothing here logs them, puts them in a URL or sends them anywhere.
 */

import { NARRATION_RATE } from "../core/constants";
import type { NameAudioRow } from "../persistence/db";
import { masterVolume, onMasterVolume } from "./volume";
import { onDeviceVoices, pickVoice } from "./narration"; // the one shared on-device voice filter and choice
import { holdVoice, soundVoiceOut } from "./sound"; // the music ducks under the name; the name plays on the sound engine's voice bus when it runs

/** The level the loudest sample of a name clip is set to, in dB below full scale. */
export const NAME_PEAK_DBFS = -1.5;

/** Quiet kept either side of the name after trimming, in ms, so the first and last sounds are not clipped. */
export const TRIM_PAD_MS = 40;

/** The slice of audio the trimmer judges as one unit, in ms (long enough to ignore a single click). */
export const TRIM_WINDOW_MS = 10;

const TRIM_BELOW_LOUDEST_DB = 30; // a window this many dB quieter than the loudest window counts as silence
const TRIM_FLOOR_DBFS = -60; // and anything under -60 dBFS is silence however quiet the recording is
const SPEECH_GUARD_MS = 8000; // the longest a device voice may take to say a name before we stop waiting
const PLAY_GUARD_EXTRA_MS = 1000; // extra time a clip may overrun its length before we stop waiting

/** What `speakName` ended up doing: the recording, the device's voice, or nothing audible. */
export type NameSpoken = "recording" | "device-voice" | "silent";

/**
 * Turn a level in dB below full scale into a plain amplitude (0 dBFS = 1.0).
 * Input: decibels. Returns the matching linear amplitude.
 */
function dbfsToAmplitude(db: number): number {
  return 10 ** (db / 20); // the decibel definition for amplitude
}

/**
 * Cut the silence before and after the spoken name.
 * Inputs: mono samples (-1..1) and their sample rate in Hz. The audio is judged in 10 ms windows by
 * their root-mean-square loudness; a window counts as sound when it is no more than 30 dB quieter
 * than the loudest window and louder than -60 dBFS. Returns a new array running from the first
 * sound window to the last, with 40 ms of the original audio kept either side (never past the ends);
 * an empty array when nothing in the clip is sound. The input is not changed.
 */
export function trimSilence(samples: Float32Array, sampleRate: number): Float32Array {
  const windowSize = Math.max(1, Math.round((sampleRate * TRIM_WINDOW_MS) / 1000)); // samples per judging window
  const windowCount = Math.ceil(samples.length / windowSize); // windows covering the whole clip (the last may be short)
  const loudness = new Float64Array(windowCount); // each window's root-mean-square level
  let loudest = 0; // the loudest window's level
  for (let w = 0; w < windowCount; w++) {
    const start = w * windowSize; // first sample of this window
    const end = Math.min(samples.length, start + windowSize); // one past its last sample
    let sumOfSquares = 0; // running energy of the window
    for (let i = start; i < end; i++) sumOfSquares += samples[i] * samples[i]; // add each sample's energy
    loudness[w] = Math.sqrt(sumOfSquares / (end - start)); // root-mean-square level of the window
    if (loudness[w] > loudest) loudest = loudness[w]; // remember the loudest so far
  }
  const threshold = Math.max(dbfsToAmplitude(TRIM_FLOOR_DBFS), loudest * dbfsToAmplitude(-TRIM_BELOW_LOUDEST_DB)); // the level that counts as sound
  let first = -1; // first window that is sound
  let last = -1; // last window that is sound
  for (let w = 0; w < windowCount; w++) {
    if (loudness[w] < threshold) continue; // a quiet window is skipped
    if (first < 0) first = w; // the first loud window found
    last = w; // the latest loud window found
  }
  if (first < 0) return new Float32Array(0); // nothing but silence: no clip at all
  const pad = Math.round((sampleRate * TRIM_PAD_MS) / 1000); // padding in samples
  const from = Math.max(0, first * windowSize - pad); // start a little before the first sound, not before the clip
  const to = Math.min(samples.length, (last + 1) * windowSize + pad); // end a little after the last sound, not past the clip
  return samples.slice(from, to); // a copy of the kept stretch
}

/**
 * Set the loudest sample of a clip to a target level.
 * Inputs: samples (-1..1) and the target in dBFS (default -1.5). Returns a new array scaled so its
 * largest absolute sample sits exactly at the target; a silent clip comes back as an unchanged copy
 * (there is nothing to scale). The input is not changed.
 */
export function normalisePeak(samples: Float32Array, targetDbfs: number = NAME_PEAK_DBFS): Float32Array {
  let peak = 0; // largest absolute sample
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i])); // find it
  if (peak === 0) return samples.slice(); // silence cannot be scaled: hand back a copy
  const gain = dbfsToAmplitude(targetDbfs) / peak; // the factor that moves the peak onto the target
  const out = new Float32Array(samples.length); // the scaled clip
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] * gain; // scale every sample by the same factor
  return out; // the clip with its peak at the target
}

/**
 * Mix every channel of a decoded clip down to one.
 * Input: a decoded AudioBuffer. Returns the average of its channels, sample by sample.
 */
function toMono(buffer: AudioBuffer): Float32Array {
  const mono = new Float32Array(buffer.length); // one channel, same length
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const channel = buffer.getChannelData(c); // this channel's samples
    for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / buffer.numberOfChannels; // add its share of the average
  }
  return mono; // the averaged channel
}

let context: AudioContext | null = null; // the one Web Audio context this module plays through, made on first use

/**
 * The shared Web Audio context, created the first time a clip plays and resumed if the browser paused it.
 * Returns null where Web Audio does not exist or refuses to start.
 */
function audioContext(): AudioContext | null {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; // standard or old-Safari name
    if (!Ctor) return null; // no Web Audio on this device
    if (!context) context = new Ctor(); // make it once
    if (context.state === "suspended") void context.resume(); // browsers start it paused until a tap
    return context; // ready to play
  } catch {
    return null; // Web Audio refused to start
  }
}

// Prepared clips, keyed by the stored bytes, so decoding and trimming happen once per recording.
const prepared = new WeakMap<ArrayBuffer, AudioBuffer>();

/**
 * Decode a stored recording and tidy it for playing: mono, silence cut, peak at -1.5 dBFS.
 * Inputs: the Web Audio context and the stored bytes. Returns the playable buffer, or null when the
 * bytes cannot be decoded or hold no sound. Caches the result per bytes object.
 */
async function preparedBuffer(ctx: AudioContext, bytes: ArrayBuffer): Promise<AudioBuffer | null> {
  const cached = prepared.get(bytes); // already prepared once?
  if (cached) return cached; // reuse it
  try {
    const decoded = await ctx.decodeAudioData(bytes.slice(0)); // decode a copy: decodeAudioData detaches what it is given
    const tidy = normalisePeak(trimSilence(toMono(decoded), decoded.sampleRate)); // mono, trimmed, level set
    if (tidy.length === 0) return null; // the recording was all silence
    const buffer = ctx.createBuffer(1, tidy.length, decoded.sampleRate); // a one-channel buffer to play
    buffer.getChannelData(0).set(tidy); // fill it with the tidied samples
    prepared.set(bytes, buffer); // remember it for next time
    return buffer; // ready to play
  } catch {
    return null; // the bytes are not audio this browser can decode
  }
}

/**
 * Measure a fresh recording for storing: how long the name lasts once its silence is cut.
 * Inputs: the recorded bytes, their media type, how long the recorder ran in ms, and the time to
 * stamp (epoch ms). Returns the row to store, holding the bytes unchanged; its length is the trimmed
 * length when the bytes decode, else the recorder's own measure.
 */
export async function prepareNameClip(bytes: ArrayBuffer, mime: string, recordedMs: number, now: number = Date.now()): Promise<NameAudioRow> {
  const ctx = audioContext(); // Web Audio, when the device has it
  const buffer = ctx ? await preparedBuffer(ctx, bytes) : null; // the tidied clip, when it decodes
  const durationMs = buffer ? Math.round(buffer.duration * 1000) : Math.round(recordedMs); // trimmed length, else the recorder's
  return { bytes, mime, durationMs, recordedAt: now }; // the row as persistence/db.ts stores it
}

let stopCurrent: (() => void) | null = null; // ends the name clip or name speech that is playing now, if any

/**
 * Stop the name clip or the device voice saying the name, if either is playing. The promise that
 * started it resolves at once. Returns nothing.
 */
export function stopNameClip(): void {
  const stop = stopCurrent; // whatever is playing now
  stopCurrent = null; // nothing is playing after this
  stop?.(); // end it (and resolve its promise)
}

/**
 * Play the stored recording as a plain audio element, used when Web Audio cannot decode it.
 * Input: the stored row. Returns true when it played to the end, false when it could not play.
 * Plays at the master volume; resolves early if stopped.
 */
function playWithMediaElement(row: NameAudioRow): Promise<boolean> {
  return new Promise((resolve) => {
    let url: string; // a same-device blob address for the bytes, never a network address
    let audio: HTMLAudioElement; // the element that plays them
    try {
      url = URL.createObjectURL(new Blob([row.bytes], { type: row.mime })); // wrap the bytes for the element
      audio = new Audio(url); // load them
    } catch {
      resolve(false); // no media element on this device
      return; // nothing more to do
    }
    let settled = false; // the promise resolves only once
    const unfollow = onMasterVolume((v) => (audio.volume = v)); // follow the quieter/louder buttons mid-clip
    const finish = (played: boolean) => {
      if (settled) return; // already resolved
      settled = true; // resolve once only
      clearTimeout(guard); // the overrun guard is no longer needed
      hold(); // the duck lifts (after its short hold)
      unfollow(); // stop following the volume
      audio.pause(); // silence it if it is still going
      URL.revokeObjectURL(url); // free the blob address
      if (stopCurrent === stopThis) stopCurrent = null; // this clip is no longer the one playing
      resolve(played); // tell the caller how it went
    };
    const stopThis = () => finish(true); // a stop counts as done, not as a failure
    const guard = setTimeout(() => finish(true), row.durationMs + PLAY_GUARD_EXTRA_MS); // never wait past the clip's length
    const hold = holdVoice(row.durationMs); // the music and effects duck under the name
    audio.volume = masterVolume(); // the player's volume, not full device volume
    audio.onended = () => finish(true); // played to the end
    audio.onerror = () => finish(false); // the element could not play it
    stopNameClip(); // only one name at a time
    stopCurrent = stopThis; // this clip is now the one a stop ends
    audio.play().catch(() => finish(false)); // start; a refused start counts as failure
  });
}

/**
 * Play the grown-up's recording of the name: decoded, silence cut, peak at -1.5 dBFS, through the
 * master volume (a change while it plays applies at once). Input: the stored row. Returns a promise
 * that resolves true once the clip has finished (or was stopped), false when it could not be played
 * at all. Falls back to a plain audio element when Web Audio cannot decode the bytes.
 */
export async function playNameClip(row: NameAudioRow): Promise<boolean> {
  if (typeof window === "undefined") return false; // no browser, no sound
  // While the sound engine runs, the name plays on its context's voice bus (which carries the master volume and
  // its limiter); otherwise on this module's own context, at the master volume.
  const shared = soundVoiceOut();
  const ctx = shared?.context ?? audioContext(); // Web Audio, when the device has it
  const buffer = ctx ? await preparedBuffer(ctx, row.bytes) : null; // the tidied clip
  if (!ctx || !buffer) return playWithMediaElement(row); // no Web Audio or no decode: try a plain element
  return new Promise((resolve) => {
    const source = ctx.createBufferSource(); // plays the buffer once
    const gain = ctx.createGain(); // the master volume knob for this clip
    source.buffer = buffer; // what to play
    gain.gain.value = shared ? 1 : masterVolume(); // the engine's voice bus already applies the master volume
    source.connect(gain); // clip into the volume knob
    gain.connect(shared?.destination ?? ctx.destination); // into the engine's voice bus, or the speakers
    const unfollow = shared ? () => {} : onMasterVolume((v) => (gain.gain.value = v)); // follow the quieter/louder buttons mid-clip
    const hold = holdVoice(buffer.duration * 1000); // the music and effects duck under the name
    let settled = false; // the promise resolves only once
    const finish = () => {
      if (settled) return; // already resolved
      settled = true; // resolve once only
      clearTimeout(guard); // the overrun guard is no longer needed
      hold(); // the duck lifts (after its short hold)
      unfollow(); // stop following the volume
      try {
        source.stop(); // silence it if it is still going
      } catch {
        // it had already stopped: nothing to silence
      }
      source.disconnect(); // unhook it from the volume knob
      if (stopCurrent === finish) stopCurrent = null; // this clip is no longer the one playing
      resolve(true); // the name has been heard (or deliberately stopped)
    };
    const guard = setTimeout(finish, buffer.duration * 1000 + PLAY_GUARD_EXTRA_MS); // never wait past the clip's length
    source.onended = finish; // played to the end
    stopNameClip(); // only one name at a time
    stopCurrent = finish; // this clip is now the one a stop ends
    source.start(); // play it now
  });
}

/**
 * Say the name with the device's own voice, on-device voices only, at the master volume and the
 * narration's speed. Input: the name. Returns true once the voice has finished (or was stopped),
 * false when there is no speech engine or no on-device voice.
 */
async function sayWithDeviceVoice(name: string): Promise<boolean> {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !window.speechSynthesis) return false; // no speech engine
  if (typeof SpeechSynthesisUtterance === "undefined") return false; // the engine cannot take a line
  const synth = window.speechSynthesis; // the device's speech engine
  const voices = await onDeviceVoices(); // the one shared filter (audio/narration.ts): voices that never leave the device
  const voice = pickVoice(voices) ?? voices[0]; // narration's warm-voice choice, else any on-device voice
  if (!voice) return false; // no on-device voice: stay silent rather than use a remote one
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(name); // the name, said on its own
    utterance.voice = voice; // the chosen on-device voice
    utterance.lang = voice.lang; // in that voice's language
    utterance.rate = NARRATION_RATE; // the same speed as every other line
    utterance.pitch = 1.15; // the narration's friendly pitch
    utterance.volume = masterVolume(); // the player's volume
    const hold = holdVoice(undefined, { deviceVoice: true, text: name }); // the device voice's level is unknown: a deeper duck
    let settled = false; // the promise resolves only once
    const finish = () => {
      if (settled) return; // already resolved
      settled = true; // resolve once only
      clearTimeout(guard); // the overrun guard is no longer needed
      hold(); // the duck lifts (after its short hold)
      if (stopCurrent === stop) stopCurrent = null; // the voice is no longer the one playing
      resolve(true); // the name has been said (or deliberately stopped)
    };
    const stop = () => {
      synth.cancel(); // silence the device voice
      finish(); // and resolve
    };
    const guard = setTimeout(finish, SPEECH_GUARD_MS); // some engines never fire "end": never wait forever
    utterance.onend = finish; // finished speaking
    utterance.onerror = finish; // the engine gave up: nothing more will be heard
    stopNameClip(); // only one name at a time
    stopCurrent = stop; // the voice is now the one a stop ends
    synth.speak(utterance); // say it
  });
}

/**
 * Say the child's name in the name's slot of a line: the grown-up's recording first, else the
 * device's own voice (on-device voices only), else nothing audible (the speech bubble still shows
 * the name). Inputs: the name (already checked by `profile/profile.ts` checkName) and the stored
 * recording, or undefined when there is none. Returns which of the three happened, once it is over.
 */
export async function speakName(name: string, row: NameAudioRow | undefined): Promise<NameSpoken> {
  if (row && (await playNameClip(row))) return "recording"; // the grown-up's own voice
  if (name && (await sayWithDeviceVoice(name))) return "device-voice"; // the device's voice, never a remote one
  return "silent"; // nothing to say it with: the bubble carries the name
}
