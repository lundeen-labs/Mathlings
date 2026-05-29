import type { Activity, Expr } from "../core/types";
import { activitySchema } from "./schema";
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  compareQuantityItems,
} from "./generators";

/** Evaluate an Expr to its numeric value. The unknown side of a balance
 *  equation is encoded in the content data as its intended answer, so both
 *  sides are fully evaluable here. */
function evalExpr(e: Expr): number {
  if (typeof e === "number") return e;
  return e.op === "+" ? e.left + e.right : e.left - e.right;
}

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    activitySchema.parse(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
    if (item.type === "balance_equation") {
      const lhs = evalExpr(item.left);
      const rhs = evalExpr(item.right);
      if (lhs !== rhs) {
        throw new Error(
          `Unbalanced balance_equation ${item.id}: left=${lhs} != right=${rhs}`,
        );
      }
    }
  }
}

function assembleContent(): Activity[] {
  const items: Activity[] = [
    ...tenFrameBuildItems(),
    ...makeTenItems(),
    ...factRecallItems(),
    ...baseTenItems(),
    ...balanceEquationItems(),
    ...numberLineJumpItems(),
    ...compareQuantityItems(),
  ];
  validateContent(items); // fail the build/import on any invalid content row
  return items;
}

// Validated at module load — importing this module throws on invalid content.
export const CONTENT: Activity[] = assembleContent();
