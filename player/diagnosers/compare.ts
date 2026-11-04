import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

const CHOICE_TAGS: readonly string[] = ["compare.chose-fewer", "compare.false-equal", "compare.missed-equal"];

/**
 * Every tag `diagnoseCompare` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). Number
 * Showdown is the same three-way choice over numerals, with pairs that are the same among its items,
 * so it shows the same three: choosing the smaller number, calling different numbers the same, and
 * missing that they are the same.
 */
export const PRODUCIBLE_COMPARE: Record<KindKeyOf<"compare_quantity">, readonly string[]> = {
  "compare_quantity:default": CHOICE_TAGS,
  "compare_quantity:numerals": CHOICE_TAGS,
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
