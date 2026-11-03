import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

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
