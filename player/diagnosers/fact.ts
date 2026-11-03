import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import { answerKey, type Answer } from "../kernel";

/**
 * Every tag `diagnoseFact` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). The
 * pending kind lists none until its diagnosis ships.
 */
export const PRODUCIBLE_FACT: Record<KindKeyOf<"fact_recall">, readonly string[]> = {
  "fact_recall:default": ["fact.count-on-error", "fact.returned-addend", "fact.added-not-subtracted", "fact.off-by-one"],
  "fact_recall:within_5": [],
};

/** Fact-recall family: a wrong typed result. */
export function diagnoseFact(activity: ActivityOf<"fact_recall">, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  const { value } = answer;
  const [a, op, b] = activity.fact;
  const result = answerKey(activity);
  if (op === "+") {
    if (Math.abs(value - result) === 1) return "fact.count-on-error";
    if (value === a || value === b) return "fact.returned-addend";
    return undefined;
  }
  // op === "-"
  if (value === a + b) return "fact.added-not-subtracted";
  if (Math.abs(value - result) === 1) return "fact.off-by-one";
  return undefined;
}
