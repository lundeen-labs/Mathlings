import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import { answerKey, slotValue, type Answer } from "../kernel";

/**
 * Every tag `diagnoseBalance` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). The
 * pending kinds list none until their diagnosis ships.
 */
export const PRODUCIBLE_BALANCE: Record<KindKeyOf<"balance_equation">, readonly string[]> = {
  "balance_equation:default": ["equality.operator-on-equals", "equality.off-by-one"],
  "balance_equation:turnaround": [],
  "balance_equation:any_slot": [],
};

/** Balance family: a wrong count for the missing side. */
export function diagnoseBalance(activity: ActivityOf<"balance_equation">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const correct = answerKey(activity);
  // The "full visible side" is whichever side is an Expr (the operator
  // expression). Computing its arithmetic sum instead of supplying the
  // relational term is the "= means the answer goes here" misconception.
  const exprSide = typeof activity.left === "number" ? "right" : "left";
  const fullSide = slotValue(activity, exprSide);
  if (value === fullSide) return "equality.operator-on-equals";
  if (Math.abs(value - correct) === 1) return "equality.off-by-one";
  return undefined;
}
