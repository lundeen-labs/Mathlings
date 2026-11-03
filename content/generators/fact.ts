import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_FACT } from "../../player/diagnosers/fact";

/** The fact-recall family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const FACT_KIND_META: Record<KindKeyOf<"fact_recall">, KindMeta> = {
  "fact_recall:default": { name: "Quick Facts", row: 27 },
  "fact_recall:within_5": { name: "Five-Finger Facts", row: 28, pending: true },
};

const FACT_TAGS = PRODUCIBLE_FACT["fact_recall:default"];

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  // 1. Addition facts within 20, easiest first (the order the skill's ladder climbs): sums to 10,
  // then the zero facts (nothing to count on), then sums past 10. Sums to 10 start pictorial (the
  // fact drawn as dots to count) and fade to the bare equation as the skill grows.
  const additions: [number, number][] = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) additions.push([a, b]);
  const rank = ([a, b]: [number, number]) => (a + b > 10 ? 2 : a === 0 || b === 0 ? 1 : 0);
  additions.sort((x, y) => rank(x) - rank(y) || x[0] + x[1] - (y[0] + y[1]) || x[0] - y[0]);
  for (const [a, b] of additions) {
    items.push({
      id: `fact:${a}+${b}`,
      type: "fact_recall",
      fact: [a, "+", b],
      skills: ["fluency.add_within_20"],
      cpa: a + b <= 10 && a > 0 && b > 0 ? "pictorial" : "abstract",
      promptAudio: `fact.${a}.add.${b}`,
      misconceptionTags: [...FACT_TAGS],
    });
  }
  // 2. Subtraction facts within 20
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a - b < 0) continue;
      items.push({
        id: `fact:${a}-${b}`,
        type: "fact_recall",
        fact: [a, "-", b],
        skills: ["fluency.add_within_20"],
        cpa: "abstract",
        promptAudio: `fact.${a}.sub.${b}`,
        misconceptionTags: [...FACT_TAGS],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function factVariants(): Activity[] {
  return [];
}
