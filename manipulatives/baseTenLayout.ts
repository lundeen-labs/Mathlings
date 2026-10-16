import type { Activity } from "../core/types";

/** Geometry shared by the Pixi and DOM base-ten paths so both stay pixel-identical. */
export const UNIT = 22; // px per unit cube
export const UNIT_GAP = 2; // gap between stacked unit cubes inside a rod
export const PAD = 16;

/** A tens-rod is a vertical stack of 10 unit cubes. */
export const ROD_UNITS = 10;
/** A rod is one cube wide. @alias */
export const ROD_W = UNIT;
export const ROD_H = ROD_UNITS * UNIT + (ROD_UNITS - 1) * UNIT_GAP;

/** Two-digit decomposition is the learning goal, so each place is clamped 0..9. */
export const MAX_PLACE = 9;

export interface BaseTenSpec {
  value: number;
}

/** Narrow the activity union to the base-ten variant (the only kind this renderer plays). */
export function asBaseTen(activity: Activity): BaseTenSpec {
  if (activity.type !== "base_ten_compose") {
    throw new Error(`BaseTenBlocks received a ${activity.type} activity`);
  }
  return { value: activity.value };
}
