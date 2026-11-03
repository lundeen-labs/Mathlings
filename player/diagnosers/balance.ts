import type { ActivityOf } from "../../core/types";
import { answerKey, slotValue, type Answer } from "../kernel";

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
