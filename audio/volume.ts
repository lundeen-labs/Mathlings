/**
 * The one master volume every sound in the game obeys: the narration sprite, the device-voice
 * fallback and the synthesized chimes. The shell sets it from the saved settings (mute = 0); the
 * audio modules read it at the moment they make a sound, so a change applies to the next sound and,
 * for the sprite, to the line playing now.
 */

/** Steps the on-screen quieter/louder buttons move between: 20% to 100% in fifths. */
export const VOLUME_STEPS = [0.2, 0.4, 0.6, 0.8, 1] as const;

let level = 0.6; // the current master volume, 0 (silent) to 1 (full); 60% until the shell says otherwise
const listeners = new Set<(v: number) => void>(); // audio modules that adjust sounds already playing

/**
 * Set the master volume. Input: a number, clamped to 0..1 (NaN counts as 0). Effect: stores it and
 * tells every listener (the sprite player turns down the line that is playing). Returns nothing.
 */
export function setMasterVolume(v: number): void {
  level = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0; // keep it inside 0..1
  for (const listener of listeners) listener(level); // update sounds that are already playing
}

/** The master volume now, 0 to 1. */
export function masterVolume(): number {
  return level; // read at the moment a sound starts
}

/**
 * Be told whenever the master volume changes. Input: a callback taking the new level. Returns a
 * function that stops the notifications.
 */
export function onMasterVolume(listener: (v: number) => void): () => void {
  listeners.add(listener); // start notifying
  return () => listeners.delete(listener); // the caller's way to stop
}

/**
 * The next step down or up from a volume. Inputs: the current volume and a direction (-1 quieter,
 * +1 louder). Returns the neighbouring step, staying at 20% or 100% at the ends.
 */
export function stepVolume(current: number, direction: -1 | 1): number {
  // Index of the step nearest the current volume (a saved value may sit between steps).
  let nearest = 0; // start at the quietest step
  for (let i = 1; i < VOLUME_STEPS.length; i++) {
    if (Math.abs(VOLUME_STEPS[i] - current) < Math.abs(VOLUME_STEPS[nearest] - current)) nearest = i; // closer step found
  }
  const next = Math.min(VOLUME_STEPS.length - 1, Math.max(0, nearest + direction)); // move one step, stay in range
  return VOLUME_STEPS[next]; // the new volume
}
