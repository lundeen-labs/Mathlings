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
 * Count On From the Bigger's strategy tags (contract wave-1b.md E14): where the counting started, read
 * from the answer's `from`. They are never misconception tags: a right sum from the smaller addend is
 * celebrated, and none of them has a correction. The evidence rule (`mastery/evidence.ts`
 * `STRATEGY_EVIDENCE`) counts only `from-bigger` and `direct` as counting on.
 */
const COUNT_ON_STRATEGIES = [
  "count_on.from-bigger", // started on the bigger addend
  "count_on.started-smaller", // started on the smaller addend
  "count_on.counted-all", // started at 0: counted both addends from the beginning of the line
  "count_on.direct", // put Rhythm straight on the sum
  "count_on.other-start", // started anywhere else, or no start was traced
] as const;

/**
 * Every strategy tag `strategyNumberLine` can emit, per kind (only Count On From the Bigger names one).
 * `content/kinds.ts` gathers these rows into `PRODUCIBLE_STRATEGIES`; the closure test in
 * `player/strategy.test.ts` holds every emitted tag to its kind's row and every row to some answer.
 */
export const PRODUCIBLE_STRATEGIES_NUMBER_LINE: Partial<Record<KindKeyOf<"number_line_jump">, readonly string[]>> = {
  "number_line_jump:count_on": COUNT_ON_STRATEGIES,
};

/** One move a Count On board traces, for {@link countOnFrom}. */
export type CountOnStep =
  /** A start card chosen: the marker is carried to its tick. */
  | { kind: "card"; tick: number }
  /** The marker came to rest on a tick of the line (a drag, a tap-to-place or a key). */
  | { kind: "rest"; tick: number }
  /** The marker sent home to its bank. */
  | { kind: "home" };

/**
 * Where a count on started, the answer's `from` (contract wave-1b.md E14), from the moves the board
 * traces: the tick of the most recent start-card choice, or else the first tick the marker rests on
 * after leaving its bank. Later moves along the line never change it (hopping 7, 8, 9 started on 7); a
 * new start-card choice, or the marker sent home to its bank, starts it again. Undefined while nothing
 * has started. Pure: the board maps its own events (a start card, a drop on a tick, a drop on the bank)
 * to these steps.
 */
export function countOnFrom(steps: readonly CountOnStep[]): number | undefined {
  let from: number | undefined;
  for (const step of steps) {
    if (step.kind === "card") from = step.tick;
    else if (step.kind === "home") from = undefined;
    else if (from === undefined) from = step.tick;
  }
  return from;
}

/**
 * The strategy of an answer on Count On From the Bigger, a total mapping of its `from` (E14): the bigger
 * addend is `from-bigger`, the smaller `started-smaller`, 0 `counted-all`, the sum itself `direct`, and
 * anything else, or no `from`, `other-start`. The bigger addend wins when both are the same. On right and
 * wrong answers alike; undefined for every other kind and for an answer that is not a landing.
 */
export function strategyNumberLine(activity: ActivityOf<"number_line_jump">, answer: Answer): string | undefined {
  if (activity.variant !== "count_on" || answer.kind !== "position") return undefined;
  const step = activity.step ?? activity.target - activity.start;
  const { from } = answer;
  if (from === Math.max(activity.start, step)) return "count_on.from-bigger";
  if (from === Math.min(activity.start, step)) return "count_on.started-smaller";
  if (from === 0) return "count_on.counted-all";
  if (from === activity.target) return "count_on.direct";
  return "count_on.other-start";
}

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
