/**
 * Speak a line that carries the child's name (design: `docs/product/expansion-plan.md` §3): the recorded
 * clip of the words before the name, then the name itself (the grown-up's recording, else an on-device
 * voice, else nothing audible), then the clip of the words after it. With no name, the line is spoken
 * without its name slot ("Welcome back!"). The name is never sent anywhere and never logged.
 */

import { NARRATION_RATE } from "../core/constants"; // the speed every voice plays at
import type { NameAudioRow } from "../persistence/db"; // the stored recording's shape
import { nameHalves, personalise } from "../profile/profile"; // the name's slot in a line
import { speakName } from "./nameClip"; // says the name itself
import { narrationDurationMs, speakText, speechGenerationNow } from "./narration"; // the recorded lines and the stop counter

/** Milliseconds per character for a line with no recorded clip (a device voice at normal speed), before the rate. */
const MS_PER_CHAR = 75; // about 13 characters a second: a calm reading pace

/** True when a piece of a line has something to say (a lone "!" is not spoken). Input: the text piece. */
function sayable(text: string): boolean {
  return /\p{L}/u.test(text); // at least one letter
}

/** Wait a number of milliseconds. Input: the wait. Returns once it has passed. */
function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms)); // a plain timer
}

/**
 * Say one piece of a line and wait until it has been heard. Inputs: the text and the speaker. Returns the
 * stop counter read just after it started, so the caller can tell whether anything stopped it since.
 */
async function sayAndWait(text: string, speaker: string): Promise<number> {
  await speakText(text, speaker); // starts the recorded clip (or the device voice)
  const started = speechGenerationNow(); // the counter now: a later stop or new line raises it
  const recorded = narrationDurationMs(text, speaker); // the clip's length at the playing speed, when it has one
  await pause(recorded ?? (text.length * MS_PER_CHAR) / NARRATION_RATE); // let it finish before the name
  return started; // for the caller's stop check
}

/**
 * Speak a line template holding {name} once. Inputs: the template ("Welcome back, {name}!"), the child's
 * name or null, the stored recording or undefined, and the speaker's voice. Returns once the whole line
 * has been said, or as soon as anything else stops speech (a new line, a tap that starts an activity).
 */
export async function speakTextWithName(template: string, name: string | null, recording: NameAudioRow | undefined, speaker: string): Promise<void> {
  const halves = nameHalves(template); // the words either side of the name
  if (!name || !halves) {
    await speakText(personalise(template, name), speaker); // no name (or no slot): the clean line, one clip
    return; // done
  }
  let generation = speechGenerationNow(); // the stop counter before anything is said
  if (sayable(halves.before)) generation = await sayAndWait(halves.before, speaker); // "Welcome back,"
  if (generation !== speechGenerationNow()) return; // something else started speaking: give way
  await speakName(name, recording); // the name, in the grown-up's voice when recorded
  if (generation !== speechGenerationNow()) return; // stopped while the name played
  if (sayable(halves.after)) await speakText(halves.after, speaker); // the rest of the line, when it has words
}
