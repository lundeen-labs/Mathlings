import type { Activity } from "../core/types";

/** Geometry shared by the Pixi and DOM base-ten paths so both stay pixel-identical. */
export const UNIT = 22; // px per unit cube
export const UNIT_GAP = 2; // gap between stacked unit cubes inside a rod
export const ROD_SPACING = 14; // horizontal gap between rods / cubes
export const PAD = 16;
export const COLUMN_GAP = 40; // gap between the tens-rods group and the ones-cubes group
export const TRAY_H = 56; // height of the add/remove tap trays

/** A tens-rod is a vertical stack of 10 unit cubes. */
export const ROD_UNITS = 10;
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

/** Pixel position of tens-rod `index` (0-based) within the rods group. */
export function rodLayout(index: number) {
  return {
    x: PAD + index * (ROD_W + ROD_SPACING),
    y: PAD,
  };
}

/** Pixel position of unit-cube `index` (0-based) within the ones group, laid out in a 2-wide column. */
export function cubeLayout(index: number) {
  const col = index % 2;
  const row = Math.floor(index / 2);
  return {
    x: col * (UNIT + ROD_SPACING),
    y: PAD + (ROD_H - 5 * (UNIT + UNIT_GAP)) + row * (UNIT + UNIT_GAP),
  };
}

/** Baseline y (px) for the small "tens" / "ones" group captions under the build area. */
export const ONES_GROUP_LABEL_Y = PAD + ROD_H + 4;

/** Left edge (px) of the ones-cubes group, placed to the right of the max rods row. */
export function onesGroupX() {
  return PAD + MAX_PLACE * (ROD_W + ROD_SPACING) + COLUMN_GAP;
}

/** Canvas size large enough for the full 9 rods + 9 ones plus the tap trays. */
export function canvasSize() {
  const rodsRight = onesGroupX() + (UNIT + ROD_SPACING) + UNIT + PAD;
  return {
    width: rodsRight,
    height: PAD + ROD_H + PAD + TRAY_H + PAD,
  };
}
