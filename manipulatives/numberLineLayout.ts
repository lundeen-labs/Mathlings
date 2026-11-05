import type { Activity, ActivityOf } from "../core/types";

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
 * The line's last number. Every line runs from 0 to at least `max(10, start, target)`: at least 0..10,
 * and always far enough to hold both the start and the target. Coconut Countdown counts back from past
 * ten (start 15, target 12), so a line sized by the target alone would leave the start, where the guide
 * stands, off the end; its last tick is the start it was given, never the answer.
 *
 * The counting-on lines run to their whole band instead: Start Here and Count On From the Bigger to 20
 * (whose sums stop at 19, `content/index.ts` `checkKind`), Vine Climb by Tens to 100. Sized to the
 * target, the target would be the last tick on almost every item, so a child could hop to the end, and
 * the board's name ("knots numbered 0 to 50") would say the answer before the ask.
 *
 * `player/answerSpace.ts` sweeps every tick of this same line, so the grader's oracle covers a landing
 * anywhere the child can put the marker, past the target included.
 */
export function lineMax(activity: ActivityOf<"number_line_jump">): number {
  const fits = Math.max(10, activity.start, activity.target);
  if (activity.variant === "count_on_from" || activity.variant === "count_on") return Math.max(20, fits);
  if (activity.variant === "decades") return Math.max(100, fits);
  return fits;
}

/** Narrow the activity union to the number-line variant (the only kind this renderer plays). */
export function asNumberLine(activity: Activity): NumberLineSpec {
  if (activity.type !== "number_line_jump") {
    throw new Error(`NumberLine received a ${activity.type} activity`);
  }
  return {
    start: activity.start,
    target: activity.target,
    step: activity.step ?? 1,
    max: lineMax(activity),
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
