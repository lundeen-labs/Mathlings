import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

const HOP_TAGS: readonly string[] = [
  "numberline.didnt-move",
  "numberline.off-by-one",
  "numberline.added-not-subtracted",
  "numberline.wrong-direction",
];

/**
 * Every tag `diagnoseNumberLine` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). Each
 * list holds exactly the tags some wrong landing on the kind's own line can produce (the closure test
 * in player/kernel.equivalence.test.ts, which sweeps the positions 0 to max(10, start, target), one
 * every `interval`), so a tag that needs a landing past that end is left out. Start Here and Vine
 * Climb by Tens draw longer lines (`lineMax` in manipulatives/numberLineLayout.ts); a landing past
 * their target is one past it (off by one, or a ten too far) or names no tag.
 */
export const PRODUCIBLE_NUMBER_LINE: Record<KindKeyOf<"number_line_jump">, readonly string[]> = {
  "number_line_jump:default": HOP_TAGS,
  // Leap Frog's hops are diagnosed like any other, but it only ever leaps forward, so it can never show
  // adding where the hop should take away (the closure test in player/kernel.equivalence.test.ts).
  "number_line_jump:leap": HOP_TAGS.filter((tag) => tag !== "numberline.added-not-subtracted"),
  // Start Here counts on from 6 or more: counting the hops from 1 instead lands far back near the start
  // of the line, which is the count-all habit, not a slip of direction.
  "number_line_jump:count_on_from": [
    "numberline.didnt-move",
    "numberline.off-by-one",
    "count.restarted-at-one",
    "numberline.wrong-direction",
  ],
  // Vine Climb by Tens has a tick only every ten, so one number off is not a landing it has; a knot
  // short of the target is losing count of the tens.
  "number_line_jump:decades": ["skip.didnt-move", "skip.lost-place", "numberline.wrong-direction"],
  // Coconut Countdown starts at the line's end (max(10, start, target) is the start), so no landing can
  // hop forward: only staying put and one number off remain.
  "number_line_jump:count_back": ["numberline.didnt-move", "numberline.off-by-one"],
  // Wave 1b's pending kind emits nothing until its package fills the row with its first items.
  "number_line_jump:count_on": [],
};

/**
 * Start Here: counting the hops from 1 instead of on from the start lands on the hop count (counting
 * "1, 2, 3" from the beginning of the line) or one past it (putting the marker on 1 and hopping from
 * there). Both sit below the start, which is at least 6, so neither is a slip of one.
 */
function restartedAtOne(activity: ActivityOf<"number_line_jump">, value: number): boolean {
  const hops = activity.target - activity.start;
  return value < activity.start && (value === hops || value === hops + 1);
}

/** Vine Climb by Tens: a wrong landing on the tens' knots. */
function diagnoseDecades(activity: ActivityOf<"number_line_jump">, value: number): string | undefined {
  const { start } = activity;
  const interval = activity.interval ?? 1;
  if (value === start) return "skip.didnt-move"; // left on its start: every hop here is ten, not one
  if (value < start) return "numberline.wrong-direction";
  // On a knot, but not the target's: the count of the tens went astray (stopped short or went on past).
  if (value % interval === 0) return "skip.lost-place";
  return undefined;
}

/** Number-line family: a wrong landing position. */
export function diagnoseNumberLine(activity: ActivityOf<"number_line_jump">, answer: Answer): string | undefined {
  if (answer.kind !== "position") return undefined;
  const { value } = answer;
  if (activity.variant === "decades") return diagnoseDecades(activity, value);
  const { start, target, step } = activity;
  if (value === start) return "numberline.didnt-move";
  if (value === target + 1 || value === target - 1) return "numberline.off-by-one";
  if (activity.variant === "count_on_from" && restartedAtOne(activity, value)) return "count.restarted-at-one";
  // Coconut Countdown's line ends at its start, so only a number typed on the pad can land past it;
  // that tag is not one its kind declares, so such an answer gets the plain hint ladder.
  if (activity.variant === "count_back") return undefined;
  if (step != null && step < 0 && value === start + Math.abs(step)) {
    return "numberline.added-not-subtracted";
  }
  // Moved the wrong way relative to the intended direction of travel.
  const intendedForward = target >= start;
  const movedForward = value > start;
  const movedBackward = value < start;
  if ((intendedForward && movedBackward) || (!intendedForward && movedForward)) {
    return "numberline.wrong-direction";
  }
  return undefined;
}
