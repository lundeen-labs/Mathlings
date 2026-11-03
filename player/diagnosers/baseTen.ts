import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

/**
 * Every tag `diagnoseBaseTen` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). The
 * pending kind lists none until its diagnosis ships.
 */
export const PRODUCIBLE_BASE_TEN: Record<KindKeyOf<"base_ten_compose">, readonly string[]> = {
  "base_ten_compose:default": ["baseten.tens-ones-swapped", "baseten.miscounted-ones", "baseten.miscounted-tens"],
  "base_ten_compose:bundle": [],
};

/** Base-ten family: a wrong tens-and-ones composition. */
export function diagnoseBaseTen(activity: ActivityOf<"base_ten_compose">, answer: Answer): string | undefined {
  if (answer.kind !== "compose") return undefined;
  const { tens, ones } = answer;
  const value = activity.value;
  if (ones * 10 + tens === value) return "baseten.tens-ones-swapped";
  if (tens === Math.floor(value / 10)) return "baseten.miscounted-ones";
  return "baseten.miscounted-tens";
}
