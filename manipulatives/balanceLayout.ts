import type { Activity, Expr } from "../core/types";
import { balanceAnswer, balanceKnownTerm } from "../core/answerKey"; // the stones the child adds and the stones already there, defined once

/**
 * Local evaluator for an `Expr` (number or `{ left, op, right }`). Mirrors the
 * private helper in `player/kernel.ts`; defined here so this module pulls in no
 * private grading helpers — the renderer narrows + describes, the kernel grades.
 */
function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/** Human-readable label for an `Expr`: a number renders bare, an expr as `a op b`. */
function labelExpr(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

export interface BalanceSpec {
  /** Which pan the child must build (the unknown side). */
  missing: "left" | "right";
  /** The opposite (known) pan that is shown to the child. */
  shownSide: "left" | "right";
  /** Numeric weight on the known pan: the total the missing pan must reach to balance. */
  shownValue: number;
  /** Display label for the known pan (e.g. "3 + 4" or "7"). */
  shownLabel: string;
  /**
   * Stones already resting on the missing pan when the item opens, locked in place: the known number
   * of that side's sum when the unknown is one number inside it (`term`: Swap Sides, Mystery Stone), else 0.
   */
  lockedCount: number;
  /** Label over the missing pan with the box in the unknown's place ("5 + ?", "? + 3"), or null when the whole side is unknown. */
  missingLabel: string | null;
  /** How many stones the child adds: the answer key (`balanceAnswer`). */
  answer: number;
}

/**
 * The label over the missing pan when the unknown is one number of its sum: the side written out with
 * "?" in the unknown's place ("5 + ?" for Swap Sides `3 + 5 = 5 + ?`, "? + 3" for Mystery Stone).
 * Input: a seesaw item. Returns the label, or null when the whole side is unknown (the pan is just empty).
 */
function missingSideLabel(activity: Extract<Activity, { type: "balance_equation" }>): string | null {
  const side = activity[activity.missing]; // the side with the unknown
  if (activity.term === undefined || typeof side === "number") return null; // the whole side is unknown: no label
  const left = activity.term === "left" ? "?" : String(side.left); // the first number, or the box
  const right = activity.term === "right" ? "?" : String(side.right); // the second number, or the box
  return `${left} ${side.op} ${right}`; // "5 + ?", "? + 3"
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
    shownValue: evalExpr(shownExpr),
    shownLabel: labelExpr(shownExpr),
    lockedCount: balanceKnownTerm(activity), // stones already on the missing pan (0 unless the unknown is one number of a sum)
    missingLabel: missingSideLabel(activity), // "5 + ?" over the missing pan, or none
    answer: balanceAnswer(activity), // the stones the child adds, from the one answer key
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
