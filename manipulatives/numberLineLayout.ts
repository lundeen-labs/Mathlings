import type { Activity } from "../core/types";

/** Geometry shared by the Pixi and DOM number-line paths so both stay pixel-identical. */
export const AXIS_PAD = 32; // px padding on each end of the axis
export const TICK_GAP = 44; // px between adjacent integer ticks (>=44px tap targets)
export const AXIS_Y = 90; // y of the horizontal axis within the canvas
export const MARKER_R = 16; // marker circle radius

export interface NumberLineSpec {
  start: number;
  target: number;
  step: number;
  /** Highest tick on the line; ticks run 0..max inclusive. */
  max: number;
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
    max: Math.max(10, activity.start, activity.target), // a jump back starts past its landing, so the start must be on the line too
  };
}

/** Pixel x of integer tick `n` along the axis. */
export function tickX(n: number): number {
  return AXIS_PAD + n * TICK_GAP;
}

/** Canvas size for a line of ticks 0..max. */
export function canvasSize(max: number) {
  return {
    width: AXIS_PAD * 2 + max * TICK_GAP,
    height: AXIS_Y + 60,
  };
}
