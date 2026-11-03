import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import { answerKey, type Answer } from "../kernel";

/**
 * Every tag `diagnoseMakeTen` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). The
 * pending kinds list none until their diagnosis ships.
 */
export const PRODUCIBLE_MAKE_TEN: Record<KindKeyOf<"make_ten">, readonly string[]> = {
  "make_ten:default": ["maketen.filled-to-ten-total", "maketen.repeated-addend", "maketen.off-by-one"],
  "make_ten:spill": [],
  "make_ten:hidden": [],
};

/** Make-ten family: a wrong count of the counters added. */
export function diagnoseMakeTen(activity: ActivityOf<"make_ten">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const addend = activity.addend;
  const complement = answerKey(activity);
  // Order: the two conceptual reversals first, then the count slip.
  if (value === 10) return "maketen.filled-to-ten-total";
  if (value === addend) return "maketen.repeated-addend";
  if (Math.abs(value - complement) === 1) return "maketen.off-by-one";
  return undefined;
}
