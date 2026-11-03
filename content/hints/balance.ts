import type { ActivityOf, Expr, HintStep } from "../../core/types";
import { rung, type ResolvedHint } from "./shared";

/** The balance family's four-rung ladder. */
export function balanceHints(activity: ActivityOf<"balance_equation">): Record<HintStep, ResolvedHint> {
  return balanceEquation(activity.left, activity.right, activity.missing);
}

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

function exprText(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

function balanceEquation(
  left: Expr,
  right: Expr,
  missing: "left" | "right"
): Record<HintStep, ResolvedHint> {
  const known = missing === "left" ? right : left;
  const knownVal = evalExpr(known);
  const answer = evalExpr(missing === "left" ? left : right);
  const knownText = exprText(known);
  return {
    nudge: rung(
      "nudge",
      "Make both sides weigh the same.",
      "Make it level — both sides equal."
    ),
    strategy: rung(
      "strategy",
      "Find the side you can already count, then make the other side match it.",
      "Count the known side, then match the other side to it."
    ),
    narrowed: rung(
      "narrowed",
      `Count the side that shows ${knownText}. Then build the glowing empty side until it is the same.`,
      "Count the full side. Build the glowing side to match it.",
      { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } }
    ),
    worked: rung(
      "worked",
      `Watch: ${knownText} equals ${knownVal}, so the missing part must make the other side ${knownVal} too — that's ${answer}. Now you try.`,
      `Both sides equal ${knownVal}; the missing part is ${answer}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the known side, ${knownText}: it equals ${knownVal}.`,
            "Level means both sides are equal.",
            `So the missing side must also equal ${knownVal}.`,
            `That makes the missing part ${answer}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
