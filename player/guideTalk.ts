/**
 * Pure timing and wording for the guide's speech bubble on the play screen (see `GuideCorner`).
 * Kept free of React so the timing rules are unit-tested on their own.
 */
import { READING_MS_PER_WORD, SPOKEN_TAIL_MS, TASK_BUBBLE_MAX_MS, TASK_BUBBLE_MIN_MS } from "../core/constants";

/** What the guide says when a child has been quiet on a task for a while (spoken in the guide's voice). */
export const TAP_ME_LINE = "Tap me if you want to hear it again!";

/**
 * How long a bubble stays up on its own, in ms: long enough to hear the spoken line through
 * (`spokenMs` + a short tail) and long enough to read the words at a slow pace, clamped between
 * TASK_BUBBLE_MIN_MS and TASK_BUBBLE_MAX_MS.
 *
 * Inputs: the bubble's text and the spoken line's length in ms (null when there is no recording).
 */
export function bubbleHoldMs(text: string, spokenMs: number | null): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length; // words on screen
  const readMs = words * READING_MS_PER_WORD; // time to read them slowly
  const hearMs = spokenMs === null ? 0 : spokenMs + SPOKEN_TAIL_MS; // time to hear the line through
  return Math.min(TASK_BUBBLE_MAX_MS, Math.max(TASK_BUBBLE_MIN_MS, readMs, hearMs)); // the longer need, within bounds
}
