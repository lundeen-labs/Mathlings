import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

const PLACE_TAGS: readonly string[] = ["baseten.tens-ones-swapped", "baseten.miscounted-ones", "baseten.miscounted-tens"];

/**
 * Every tag `diagnoseBaseTen` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). Bamboo
 * Bundler's answer is the same tens and ones (its tens are tied from ones), so its wrong answers are
 * the same three: a miscounted bundle, miscounted loose sticks, or the digits swapped on the pad.
 */
export const PRODUCIBLE_BASE_TEN: Record<KindKeyOf<"base_ten_compose">, readonly string[]> = {
  "base_ten_compose:default": PLACE_TAGS,
  "base_ten_compose:bundle": PLACE_TAGS,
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
