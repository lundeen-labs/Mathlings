import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

const COUNT_TAGS: readonly string[] = ["tenframe.off-by-one", "tenframe.frame-confusion"];

/**
 * Every tag `diagnoseTenFrame` can emit, per kind. Every item declares its kind's list
 * (`validateContent`), and `CORRECTIONS` covers the union.
 */
export const PRODUCIBLE_TEN_FRAME: Record<KindKeyOf<"ten_frame_build">, readonly string[]> = {
  "ten_frame_build:default": COUNT_TAGS,
  "ten_frame_build:chain": COUNT_TAGS, // Barrel of Monkeys grades and diagnoses like the basket
  "ten_frame_build:scatter": ["count.double-counted", "count.skipped"],
  "ten_frame_build:fill_to": ["onemore.no-change", "onemore.wrong-direction", "tenframe.off-by-one"],
  "ten_frame_build:join": ["join.repeated-start", "tenframe.off-by-one"],
  // Wave 1b's pending kinds emit nothing until their package fills the row with their first items.
  "ten_frame_build:separate": [],
  "ten_frame_build:double": [],
  "ten_frame_build:story": [],
};

/**
 * How far a scattered count can miss and still read as a counting slip: one or two counted twice, one
 * or two missed. A bigger miss is a guess, not a slip, and gets the generic ladder (no tag).
 */
const COUNT_SLIP = 2;

/**
 * Ten-frame family: a wrong count against the target. Each kind's checks are ordered most specific
 * first, and each kind emits only its own list's tags.
 *   default, chain  one off; a whole frame off (ten too many or too few)
 *   scatter         the numeral is over the count (some counted twice) or under it (some missed)
 *   fill_to         the basket left as it was; changed the other way (one less for one more); one off
 *   join            one off; the start put on again (prefill + prefill) when that is not also one off
 */
export function diagnoseTenFrame(activity: ActivityOf<"ten_frame_build">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const target = activity.target;
  const prefill = activity.prefill ?? 0;
  switch (activity.variant) {
    case "scatter":
      if (value > target && value - target <= COUNT_SLIP) return "count.double-counted";
      if (value < target && target - value <= COUNT_SLIP) return "count.skipped";
      return undefined;
    case "fill_to":
      if (value === prefill) return "onemore.no-change";
      if (value === 2 * prefill - target) return "onemore.wrong-direction";
      if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
      return undefined;
    case "join":
      // When the start put on again is also one off the total (2 + 3 answered 4), either slip could
      // explain it; the plain "count again" correction is right for both, so one off wins there.
      if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
      // A log that starts with one frog: 2 is one frog put on, not the start put on again.
      if (prefill >= 2 && value === 2 * prefill) return "join.repeated-start";
      return undefined;
    case "chain":
    case undefined:
      if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
      if (value === target + 10 || value === target - 10) return "tenframe.frame-confusion";
      return undefined;
    case "separate":
    case "double":
    case "story":
      // Wave 1b's pending kinds have no items and emit no tag (their PRODUCIBLE_TEN_FRAME rows are empty).
      return undefined;
    default: {
      const _exhaustive: never = activity.variant;
      return _exhaustive;
    }
  }
}
