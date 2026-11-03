import type { Activity } from "../core/types";

/** Geometry shared by the Pixi and DOM number-line paths so both stay pixel-identical. */
export const AXIS_PAD = 32; // px padding on each end of the axis
export const TICK_GAP = 44; // px between adjacent drawn ticks (>=44px tap targets)
export const AXIS_Y = 90; // y of the horizontal axis within the canvas
export const MARKER_R = 16; // marker circle radius

export interface NumberLineSpec {
  start: number;
  target: number;
  step: number;
  /** Highest tick on the line; ticks run 0..max inclusive, one every `interval`. */
  max: number;
  /** The value between two drawn ticks: 1 for a line of whole numbers, 10 for Vine Climb by Tens. */
  interval: number;
}

/**
 * Narrow the activity union to the number-line variant (the only kind this renderer plays).
 *
 * The line runs from 0 to `max(10, start, target)`: at least 0..10, and always far enough to hold
 * both the start and the target. Coconut Countdown counts back from past ten (start 15, target 12),
 * so a line sized by the target alone would leave the start, where the guide stands, off the end.
 * The grader's answer space (`player/answerSpace.ts`) sizes every line the same way.
 */
export function asNumberLine(activity: Activity): NumberLineSpec {
  if (activity.type !== "number_line_jump") {
    throw new Error(`NumberLine received a ${activity.type} activity`);
  }
  return {
    start: activity.start,
    target: activity.target,
    step: activity.step ?? 1,
    max: Math.max(10, activity.start, activity.target),
    interval: activity.interval ?? 1,
  };
}

/** The values the line draws a tick at: 0, `interval`, 2 × `interval`, … up to `max`. */
export function tickValues(max: number, interval = 1): number[] {
  const out: number[] = [];
  for (let n = 0; n <= max; n += interval) out.push(n);
  return out;
}

/** Pixel x of the tick for value `n` along the axis (ticks are `interval` apart in value, TICK_GAP in px). */
export function tickX(n: number, interval = 1): number {
  return AXIS_PAD + (n / interval) * TICK_GAP;
}

/** Canvas size for a line of ticks 0..max, one every `interval`. */
export function canvasSize(max: number, interval = 1) {
  return {
    width: AXIS_PAD * 2 + (max / interval) * TICK_GAP,
    height: AXIS_Y + 60,
  };
}
