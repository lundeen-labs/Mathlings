import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

/** Ten-frame family: a wrong count against the target. */
export function diagnoseTenFrame(activity: ActivityOf<"ten_frame_build">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const target = activity.target;
  if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
  if (value === target + 10 || value === target - 10) return "tenframe.frame-confusion";
  return undefined;
}
