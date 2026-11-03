import type { ActivityOf } from "../../core/types";
import { answerKey, type Answer } from "../kernel";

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
