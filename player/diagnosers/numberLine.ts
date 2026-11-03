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
 * Every tag `diagnoseNumberLine` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). The
 * pending kinds list none until their diagnosis ships.
 */
export const PRODUCIBLE_NUMBER_LINE: Record<KindKeyOf<"number_line_jump">, readonly string[]> = {
  "number_line_jump:default": HOP_TAGS,
  // Leap Frog's hops are diagnosed like any other, but it only ever leaps forward, so it can never show
  // adding where the hop should take away (the closure test in player/kernel.equivalence.test.ts).
  "number_line_jump:leap": HOP_TAGS.filter((tag) => tag !== "numberline.added-not-subtracted"),
  "number_line_jump:count_on_from": [],
  "number_line_jump:decades": [],
  "number_line_jump:count_back": [],
};

/** Number-line family: a wrong landing position. */
export function diagnoseNumberLine(activity: ActivityOf<"number_line_jump">, answer: Answer): string | undefined {
  if (answer.kind !== "position") return undefined;
  const { value } = answer;
  const { start, target, step } = activity;
  if (value === start) return "numberline.didnt-move";
  if (value === target + 1 || value === target - 1) return "numberline.off-by-one";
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
