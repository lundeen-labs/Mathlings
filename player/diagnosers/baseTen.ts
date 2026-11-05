import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { Answer } from "../kernel";

/** The three place-value misses, in the order `diagnoseBaseTen` checks them: swapped, ones, tens. */
const PLACE_TAGS = ["baseten.tens-ones-swapped", "baseten.miscounted-ones", "baseten.miscounted-tens"] as const;

/**
 * Bamboo Bundler's readings of the same three misses. Its answer is the same tens and ones (its tens
 * are tied from ones), but its words are "tens" and "ones left over", as its hints say, never the
 * legacy board's "long sticks" and "singles", whose rendered copy is frozen.
 */
const BUNDLE_TAGS = ["baseten.bundle-tens-ones-swapped", "baseten.bundle-miscounted-ones", "baseten.bundle-miscounted-tens"] as const;

/**
 * Every tag `diagnoseBaseTen` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules): a
 * miscounted ten, miscounted ones, or the digits swapped (on the mat or typed on the pad).
 */
export const PRODUCIBLE_BASE_TEN: Record<KindKeyOf<"base_ten_compose">, readonly string[]> = {
  "base_ten_compose:default": PLACE_TAGS,
  "base_ten_compose:bundle": BUNDLE_TAGS,
  // Wave 1b's pending kind emits nothing until its package fills the row with its first items.
  "base_ten_compose:another_way": [],
};

/** Base-ten family: a wrong tens-and-ones composition, named in its kind's own words. */
export function diagnoseBaseTen(activity: ActivityOf<"base_ten_compose">, answer: Answer): string | undefined {
  if (answer.kind !== "compose") return undefined;
  const [swapped, miscountedOnes, miscountedTens] = activity.variant === "bundle" ? BUNDLE_TAGS : PLACE_TAGS;
  const { tens, ones } = answer;
  const value = activity.value;
  if (ones * 10 + tens === value) return swapped;
  if (tens === Math.floor(value / 10)) return miscountedOnes;
  return miscountedTens;
}
