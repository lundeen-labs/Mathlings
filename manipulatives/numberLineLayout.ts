import type { Activity } from "../core/types";

/** Geometry shared by the Pixi and DOM number-line paths so both stay pixel-identical. */
export const AXIS_PAD = 32; // px padding on each end of the axis
export const TICK_GAP = 44; // px between adjacent integer ticks (>=44px tap targets)
/**
 * px between adjacent stops on a skip-count line (a stop every 10 on Vine Climb by Tens). Wider
 * than {@link TICK_GAP} because such a line has few stops and their numbers have two or three digits.
 */
export const STOP_GAP = 72;
export const AXIS_Y = 90; // y of the horizontal axis within the canvas
export const MARKER_R = 16; // marker circle radius

export interface NumberLineSpec {
  start: number;
  target: number;
  step: number;
  /** Highest stop on the line; stops run 0, tick, 2·tick … max inclusive. */
  max: number;
  /** The gap between two marked stops: 1 on a counting line, 10 on the vine of tens. */
  tick: number;
}

/**
 * Narrow the activity union to the number-line variant (the only kind this renderer plays). Input:
 * any activity. Returns its start, target, step, the gap between stops (`tick`, default 1) and the
 * last stop (`max`: the item's own when it names one, else 10, and never below the start or the
 * target). Throws on any other activity type.
 */
export function asNumberLine(activity: Activity): NumberLineSpec {
  if (activity.type !== "number_line_jump") {
    throw new Error(`NumberLine received a ${activity.type} activity`);
  }
  const tick = activity.tick ?? 1; // the gap between marked stops
  const authored = activity.max ?? 10; // the line the item asks for, else the classic 0..10
  return {
    start: activity.start, // where the marker begins
    target: activity.target, // where it should land
    step: activity.step ?? 1, // the authored jump
    max: Math.max(authored, activity.target, activity.start), // the line always reaches both ends of the jump
    tick, // one stop every `tick` numbers
  };
}

/**
 * The scene px between two neighbouring stops on a line whose stops are `tick` apart. Input: the
 * gap between stops in numbers. Returns {@link TICK_GAP} for a counting line, {@link STOP_GAP} for a
 * skip-count line.
 */
export function stopGap(tick = 1): number {
  return tick > 1 ? STOP_GAP : TICK_GAP; // wider stops when there are few of them
}

/**
 * Pixel x of the stop for number `n` along the axis. Inputs: the number, and the gap between stops
 * (default 1, so `tickX(n)` is the classic one-tick-per-number line). Returns the scene x: the
 * stop's index (`n / tick`) times the stop gap, after the end padding.
 */
export function tickX(n: number, tick = 1): number {
  return AXIS_PAD + (n / tick) * stopGap(tick); // index of the stop, spaced by the stop gap
}

/**
 * The numbers of every stop on a line. Input: the last stop and the gap between stops. Returns 0,
 * tick, 2·tick … max in order (eleven stops for 0 to 100 by tens, twenty-one for 0 to 20 by ones).
 */
export function stopValues(spec: Pick<NumberLineSpec, "max" | "tick">): number[] {
  const stops: number[] = []; // the stops, smallest first
  for (let n = 0; n <= spec.max; n += spec.tick) stops.push(n); // one stop per tick
  return stops; // hand back the stops, smallest first
}

/**
 * Canvas size for a line of stops 0..max. Inputs: the last stop and the gap between stops (default
 * 1). Returns the width (both pads plus one stop gap per stop after the first) and the height.
 */
export function canvasSize(max: number, tick = 1) {
  return {
    width: AXIS_PAD * 2 + (max / tick) * stopGap(tick), // the pads plus the stop gaps
    height: AXIS_Y + 60, // the axis and the numbers under it
  };
}
