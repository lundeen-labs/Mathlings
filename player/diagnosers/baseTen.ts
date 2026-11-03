import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

/** Base-ten family: a wrong tens-and-ones composition. */
export function diagnoseBaseTen(activity: ActivityOf<"base_ten_compose">, answer: Answer): string | undefined {
  if (answer.kind !== "compose") return undefined;
  const { tens, ones } = answer;
  const value = activity.value;
  if (ones * 10 + tens === value) return "baseten.tens-ones-swapped";
  if (tens === Math.floor(value / 10)) return "baseten.miscounted-ones";
  return "baseten.miscounted-tens";
}
