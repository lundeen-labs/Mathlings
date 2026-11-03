import type { ActivityOf, Expr } from "../../core/types";
import type { Answer } from "../kernel";

/**
 * Inline Expr evaluator — kept local so `diagnose` stays pure and free of a
 * runtime dependency on `kernel`/`content` (they each carry their own copy of
 * this two-line helper for the same reason). An `Expr` is either a literal or a
 * single binary op.
 */
function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/** Balance family: a wrong count for the missing side. */
export function diagnoseBalance(activity: ActivityOf<"balance_equation">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const correct = evalExpr(activity[activity.missing]);
  // The "full visible side" is whichever side is an Expr (the operator
  // expression). Computing its arithmetic sum instead of supplying the
  // relational term is the "= means the answer goes here" misconception.
  const exprSide: Expr =
    typeof activity.left === "number" ? activity.right : activity.left;
  const fullSide = evalExpr(exprSide);
  if (value === fullSide) return "equality.operator-on-equals";
  if (Math.abs(value - correct) === 1) return "equality.off-by-one";
  return undefined;
}
