import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

const COUNT_TAGS: readonly string[] = ["tenframe.off-by-one", "tenframe.frame-confusion"];

/**
 * Every tag `diagnoseTenFrame` can emit, per kind. Every item declares its kind's list
 * (`validateContent`), and `CORRECTIONS` covers the union. A pending kind has no items yet and lists
 * none: the family package writes its diagnosis and its tags together, then clears the pending flag.
 */
export const PRODUCIBLE_TEN_FRAME: Record<KindKeyOf<"ten_frame_build">, readonly string[]> = {
  "ten_frame_build:default": COUNT_TAGS,
  "ten_frame_build:chain": COUNT_TAGS, // Barrel of Monkeys grades and diagnoses like the basket
  "ten_frame_build:scatter": [],
  "ten_frame_build:fill_to": [],
  "ten_frame_build:join": [],
};

/** Ten-frame family: a wrong count against the target. */
export function diagnoseTenFrame(activity: ActivityOf<"ten_frame_build">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const target = activity.target;
  if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
  if (value === target + 10 || value === target - 10) return "tenframe.frame-confusion";
  return undefined;
}
