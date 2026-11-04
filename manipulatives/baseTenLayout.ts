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

/** The pieces in the tray: tens (rods, or bamboo bundles) and ones (cubes, nuts or loose sticks). */
export interface TraySupply {
  rods: number;
  units: number;
}

/**
 * The standard tray: 9 tens (the most a two-digit number needs) and 10 ones (one full group of ten),
 * so any value 0..99 can be built. Free play and Tower of Tens use it.
 */
export const STANDARD_SUPPLY: Readonly<TraySupply> = { rods: MAX_PLACE, units: 10 };

export interface BaseTenSpec {
  value: number;
  /** The tray the item starts with: its own `supply` (Bamboo Bundler: loose ones only), else the standard one. */
  supply: TraySupply;
}

/** Narrow the activity union to the base-ten variant (the only kind this renderer plays). */
export function asBaseTen(activity: Activity): BaseTenSpec {
  if (activity.type !== "base_ten_compose") {
    throw new Error(`BaseTenBlocks received a ${activity.type} activity`);
  }
  return { value: activity.value, supply: { ...(activity.supply ?? STANDARD_SUPPLY) } };
}
