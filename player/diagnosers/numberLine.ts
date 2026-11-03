import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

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
