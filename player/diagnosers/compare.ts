import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

/**
 * Every tag `diagnoseCompare` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). The
 * pending kind lists none until its diagnosis ships.
 */
export const PRODUCIBLE_COMPARE: Record<KindKeyOf<"compare_quantity">, readonly string[]> = {
  "compare_quantity:default": ["compare.chose-fewer", "compare.false-equal", "compare.missed-equal"],
  "compare_quantity:numerals": [],
};

/** Compare family: a wrong choice between the two bunches. */
export function diagnoseCompare(activity: ActivityOf<"compare_quantity">, answer: Answer): string | undefined {
  if (answer.kind !== "choice") return undefined;
  const { a, b } = activity;
  const chose = answer.value;
  if (a === b) {
    // Equal quantities but the child picked a side.
    return chose !== "equal" ? "compare.missed-equal" : undefined;
  }
  if (chose === "equal") return "compare.false-equal";
  // Unequal quantities: did the child pick the side with FEWER?
  const fewer = a < b ? "a" : "b";
  if (chose === fewer) return "compare.chose-fewer";
  return undefined;
}
