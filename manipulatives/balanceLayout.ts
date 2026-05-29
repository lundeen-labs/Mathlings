import type { Activity, Expr } from "../core/types";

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
  /** Numeric weight on the known pan (also the answer key, since content is balanced). */
  shownValue: number;
  /** Display label for the known pan (e.g. "3 + 4" or "7"). */
  shownLabel: string;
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
 * Beam tilt in radians given the two pan counts. The beam tips toward the
 * heavier pan and sits level when the counts are equal. We only use the SIGN of
 * the difference (magnitude is clamped) so the visual reads as "balanced" vs
 * "tilts left/right" — correctness never depends on the angle.
 */
export const MAX_TILT = 0.18; // ~10 degrees
export function beamTilt(leftCount: number, rightCount: number): number {
  const diff = rightCount - leftCount; // right heavier -> right end drops -> positive rotation
  if (diff === 0) return 0;
  return Math.sign(diff) * MAX_TILT;
}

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
