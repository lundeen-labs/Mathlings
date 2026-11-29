/**
 * Geometry of Octopus Cave's pearl path: the numbers 1 to 120 hang in strings of ten (a 120 chart:
 * 1-10, 11-20, ..., 111-120), so ten more is the pearl straight below and ten less straight above.
 *
 * A phone can never show all twelve strings with 56 px pearls, so each item shows a WINDOW of three
 * strings. A count shows the strings it crosses with room around them; ten more or less shows the
 * start's string in the middle, so the strings above AND below are both there and the way to go is
 * the child's to find (only at 1-10 and 111-120 is one side the edge of the path). Coordinates are
 * scene units with one pearl pitch = {@link PITCH}; the renderer scales them so a pitch is never under
 * 56 CSS px.
 */
import type { Activity } from "../core/types";

/** Scene units between two pearls on a string (the renderer draws it at 56 to 100 CSS px). */
export const PITCH = 100;
/** Scene units between two strings: a little more than a pitch, so Inky's head fits between them. */
export const ROW_PITCH = 112;
/** A pearl's radius (scene units). */
export const PEARL_R = 40;
/** Pearls on one string. */
export const PER_STRING = 10;
/** Strings shown at once. */
export const WINDOW_STRINGS = 3;
/** The last string (111-120). */
const LAST_STRING = 11;
/** Room above the top string for Inky's head (scene units). */
export const HEADROOM = 26;

export interface PathSpec {
  start: number;
  target: number;
  step: 1 | 10;
  /** The first string shown (0 = 1-10, 11 = 111-120). */
  firstString: number;
}

/** The string (row) a number hangs on: 0 for 1-10, 11 for 111-120. */
export function stringOf(n: number): number {
  return Math.floor((n - 1) / PER_STRING);
}

const clampFirst = (first: number): number => Math.max(0, Math.min(LAST_STRING - WINDOW_STRINGS + 1, first));

/** Narrow to the pearl-path variant and pick its window of strings. */
export function asNumberPath(activity: Activity): PathSpec {
  if (activity.type !== "number_path") throw new Error(`NumberPath received a ${activity.type} activity`);
  const { start, target, step } = activity;
  if (step === 10) return { start, target, step, firstString: clampFirst(stringOf(start) - 1) }; // the start in the middle
  const lo = stringOf(Math.min(start, target));
  const hi = stringOf(Math.max(start, target));
  const spare = WINDOW_STRINGS - (hi - lo + 1); // strings left over around the count
  return { start, target, step, firstString: clampFirst(lo - Math.floor(spare / 2)) };
}

/** The numbers shown in a window, in path order. */
export function windowNumbers(spec: PathSpec): number[] {
  const first = spec.firstString * PER_STRING + 1;
  return Array.from({ length: WINDOW_STRINGS * PER_STRING }, (_, i) => first + i);
}

/** A pearl's centre in scene units (row 0 is the window's first string). */
export function pearlPos(spec: PathSpec, n: number): { x: number; y: number } {
  const row = stringOf(n) - spec.firstString;
  const col = (n - 1) % PER_STRING;
  return { x: PITCH / 2 + col * PITCH, y: HEADROOM + ROW_PITCH / 2 + row * ROW_PITCH };
}

/** The scene's full size in scene units. */
export const SCENE_W = PER_STRING * PITCH;
export const SCENE_H = HEADROOM + WINDOW_STRINGS * ROW_PITCH;
