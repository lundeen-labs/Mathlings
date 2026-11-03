/**
 * The two CPA tiers a {@link import("../interaction/scene").Scene} can be drawn at.
 *
 * - `concrete`: story pieces (bananas, coconuts, bamboo tens and nut ones, Rhythm the frog, river stones) the child moves.
 * - `pictorial`: the SAME scene and the SAME moves, drawn as plain marks (dots,
 *   sticks and small squares, a plain marker). The scene builders shrink each piece
 *   to its mark size; the {@link import("../game/Stage").default} draws the mark skin.
 *
 * The third tier, `abstract`, is not a scene at all: the child reads the number
 * sentence and answers on {@link import("../manipulatives/AbstractPad").default}.
 * Each renderer routes `abstract` there before it builds a scene, so a scene builder
 * handed `abstract` is a wiring error and says so.
 */

import type { CpaLevel } from "../core/types";

export type SceneTier = Exclude<CpaLevel, "abstract">;

/** Narrow a CPA level to a scene tier; `abstract` is answered on the AbstractPad. */
export function sceneTier(level: CpaLevel): SceneTier {
  if (level === "abstract") {
    throw new Error("The abstract tier is answered on the AbstractPad, not on a scene");
  }
  return level;
}

/**
 * Pictorial marks are drawn smaller than the story pieces they stand for (a dot is
 * a mark, a banana is an object). Hit areas never shrink below the 44px minimum: the
 * Stage pads every piece's button to it whatever the drawn size.
 */
export const PICTORIAL_MARK_SCALE = 0.75;

/** A piece dimension at a tier: unchanged when concrete, scaled to a mark when pictorial. */
export function markSize(size: number, tier: SceneTier): number {
  return tier === "pictorial" ? Math.round(size * PICTORIAL_MARK_SCALE) : size;
}
