/**
 * The loop seam, welded inside the decoded samples (docs/plans/specs/audio-music-sfx.md section 2.6). Every
 * music file holds margin | loop | margin, and the margin after the loop is the waveform that naturally carries
 * on past the loop's end (the render is cyclic). So the few milliseconds after the loop's end are crossfaded into
 * the loop's head: playback that wraps from loopEnd back to loopStart then continues exactly as the music would,
 * whatever start-up delay the codec added (Opus pre-skip, AAC priming), because the margins hold the continuation.
 *
 * The crossfade is equal-gain (linear), not equal-power: the two signals are nearly identical, and an equal-power
 * fade between correlated signals swells 3 dB in the middle (critique M8; weld.test.ts checks there is no bump).
 */

/** How long the weld's crossfade lasts: 10 ms. */
export const WELD_SECONDS = 0.01;

/**
 * Weld one channel's seam in place. Inputs: the channel's samples, the loop's first frame, the loop's length in
 * frames and the crossfade's length in frames (clamped to the margin after the loop). For each frame k of the
 * crossfade, the head becomes (1 - k/N) x the continuation after the loop end + (k/N) x the head itself. Returns
 * the number of frames welded (0 when there is no margin to weld from).
 */
export function weldLoop(samples: Float32Array, loopStart: number, loopFrames: number, weldFrames: number): number {
  const loopEnd = loopStart + loopFrames; // the first frame after the loop
  const frames = Math.max(0, Math.min(weldFrames, samples.length - loopEnd, loopFrames)); // never read past the file
  for (let k = 0; k < frames; k++) {
    const t = k / frames; // 0 at the seam, rising to 1
    samples[loopStart + k] = (1 - t) * samples[loopEnd + k] + t * samples[loopStart + k]; // equal-gain crossfade
  }
  return frames;
}

/** The largest step between neighbouring samples in [from, to). Input: samples and a range. Used by tests and checks. */
export function largestStep(samples: Float32Array, from = 1, to = samples.length): number {
  let largest = 0;
  for (let i = Math.max(1, from); i < to; i++) largest = Math.max(largest, Math.abs(samples[i] - samples[i - 1]));
  return largest;
}
