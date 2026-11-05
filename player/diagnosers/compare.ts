import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

/**
 * Every tag `diagnoseCompare` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). Number
 * Showdown is the same three-way choice over numerals, with pairs that are the same among its items,
 * so it reads the same three misses: choosing the smaller number, calling different numbers the same,
 * and missing that they are the same. The first two have numeral-card tags of their own, whose
 * corrections speak of numbers rather than bunches; missing that they are the same keeps its tag,
 * whose copy ("count both again") reads right on both boards.
 */
export const PRODUCIBLE_COMPARE: Record<KindKeyOf<"compare_quantity">, readonly string[]> = {
  "compare_quantity:default": ["compare.chose-fewer", "compare.false-equal", "compare.missed-equal"],
  "compare_quantity:numerals": ["compare.chose-smaller-number", "compare.false-equal-numbers", "compare.missed-equal"],
  // Wave 1b's pending kind emits nothing until its package fills the row with its first items.
  "compare_quantity:spots": [],
};

/** Compare family: a wrong choice between the two bunches, or the two numbers on Number Showdown. */
export function diagnoseCompare(activity: ActivityOf<"compare_quantity">, answer: Answer): string | undefined {
  if (answer.kind !== "choice") return undefined;
  const { a, b } = activity;
  const chose = answer.value;
  const numerals = activity.variant === "numerals";
  if (a === b) {
    // Equal quantities but the child picked a side.
    return chose !== "equal" ? "compare.missed-equal" : undefined;
  }
  if (chose === "equal") return numerals ? "compare.false-equal-numbers" : "compare.false-equal";
  // Unequal quantities: did the child pick the side with FEWER?
  const fewer = a < b ? "a" : "b";
  if (chose === fewer) return numerals ? "compare.chose-smaller-number" : "compare.chose-fewer";
  return undefined;
}
