import type { Activity, Expr } from "../core/types";
import { boxKey, slotValue } from "../player/kernel";

/** Human-readable label for an `Expr`: a number renders bare, an expr as `a op b`. */
function labelExpr(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

/**
 * How the child fills the missing pan:
 *   add   put stones on it: the whole missing side ("3 + 4 = ?"), or a sum's unknown operand, its known
 *         operand's stones already lying on the pan ("3 + ? = 8", "3 + 5 = 5 + ?");
 *   take  take stones off it: a take-away's unknown part, the pan starting with its first number
 *         ("8 − ? = 5": eight stones, take off until it balances);
 *   none  no pan can hold it: an unknown first number of a take-away ("? − 3 = 5"), played only as
 *         the number sentence (`tiersFor`).
 */
export type BalanceMode = "add" | "take" | "none";

export interface BalanceSpec {
  /** Which pan the child must build (the unknown side). */
  missing: "left" | "right";
  /** The opposite (known) pan that is shown to the child. */
  shownSide: "left" | "right";
  /**
   * Numeric weight on the known pan: that side's value (`slotValue`). When the whole missing side is
   * the unknown it is also the answer key, since content is balanced.
   */
  shownValue: number;
  /** Display label for the known pan (e.g. "3 + 4" or "7"). */
  shownLabel: string;
  /**
   * The number that goes in the box (`boxKey`): the whole missing side, or the unknown operand. A judge
   * kind has no box (its answer is a verdict, `answerKey`): there it is the right side's value.
   */
  key: number;
  /** The missing side as the child reads it: "?" for a whole side, "5 + ?" or "8 − ?" for an operand. */
  missingLabel: string;
  mode: BalanceMode;
  /**
   * Stones on the missing pan when the board starts: the known operand of a sum (locked, given), or
   * the first number of a take-away (removable). 0 for a whole missing side.
   */
  start: number;
}

/** The missing side's shape: how it is filled, what is on its pan at the start, and how it reads. */
function missingSide(activity: Extract<Activity, { type: "balance_equation" }>): Pick<BalanceSpec, "missingLabel" | "mode" | "start"> {
  const side = activity[activity.missing];
  if (activity.unknown === undefined || typeof side === "number") return { missingLabel: "?", mode: "add", start: 0 };
  const left = activity.unknown === "left" ? "?" : String(side.left);
  const right = activity.unknown === "right" ? "?" : String(side.right);
  const missingLabel = `${left} ${side.op === "-" ? "−" : "+"} ${right}`;
  if (side.op === "+") return { missingLabel, mode: "add", start: activity.unknown === "left" ? side.right : side.left };
  return activity.unknown === "right" ? { missingLabel, mode: "take", start: side.left } : { missingLabel, mode: "none", start: 0 };
}

/** Narrow the activity union to the balance variant (the only kind this renderer plays). */
export function asBalance(activity: Activity): BalanceSpec {
  if (activity.type !== "balance_equation") {
    throw new Error(`BalanceScale received a ${activity.type} activity`);
  }
  const shownSide: "left" | "right" = activity.missing === "right" ? "left" : "right";
  const shownExpr = activity[shownSide];
  return {
    missing: activity.missing,
    shownSide,
    shownValue: slotValue(activity, shownSide),
    shownLabel: labelExpr(shownExpr),
    key: boxKey(activity),
    ...missingSide(activity),
  };
}

// --- Pixel geometry for the Pixi pan-balance scene -------------------------

/** Overall scene size. */
export const SCENE_W = 360;
export const SCENE_H = 240;

/** Beam pivot (fulcrum apex) location. */
export const PIVOT_X = SCENE_W / 2;
export const PIVOT_Y = 96;

/** Half-length of the beam (pan attachment is at the beam ends). */
export const BEAM_HALF = 130;
/** Beam thickness. */
export const BEAM_H = 10;

/** Drop from a beam end down to its pan. */
export const PAN_DROP = 56;
/** Pan plate half-width and height. */
export const PAN_HALF_W = 52;
export const PAN_H = 12;

/** Fulcrum (triangular post) base half-width and the post height down to the floor. */
export const FULCRUM_HALF_W = 34;
export const FLOOR_Y = SCENE_H - 18;

/** Weight disc radius and spacing when stacked on a pan. */
export const DISC_R = 9;
export const DISC_GAP = 4;
/** Discs per row before stacking upward. */
export const DISCS_PER_ROW = 5;

/**
 * Local-space disc positions for `count` weights on a pan, laid out in rows of
 * `DISCS_PER_ROW` stacking upward from the pan plate. Origin is the pan center.
 */
export function discPositions(count: number): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const step = DISC_R * 2 + DISC_GAP;
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / DISCS_PER_ROW);
    const col = i % DISCS_PER_ROW;
    const inRow = Math.min(count - row * DISCS_PER_ROW, DISCS_PER_ROW);
    const rowWidth = (inRow - 1) * step;
    out.push({
      x: -rowWidth / 2 + col * step,
      y: -PAN_H / 2 - DISC_R - row * step,
    });
  }
  return out;
}
