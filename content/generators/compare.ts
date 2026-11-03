import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_COMPARE } from "../../player/diagnosers/compare";

/** The compare family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const COMPARE_KIND_META: Record<KindKeyOf<"compare_quantity">, KindMeta> = {
  "compare_quantity:default": {
    name: "Bigger Bunch",
    row: 13,
    concreteOnly: "Counters draws the bunches of bananas with their numerals and has no pictorial or abstract form",
  },
  "compare_quantity:numerals": { name: "Number Showdown", row: 15, pending: true },
};

export function compareQuantityItems(): Activity[] {
  const items: Activity[] = [];
  const seen = new Set<string>();
  // Spread of pairs in 0..10: clear differences (±3), close calls (±1), and
  // equalities (0). Curated rather than the full 121-pair cross product so the
  // pool stays a manageable, varied set for the [0.75,0.85] selector band.
  for (let a = 1; a <= 9; a++) {
    for (const delta of [-3, -1, 0, 1, 3]) {
      const b = a + delta;
      if (b < 0 || b > 10) continue;
      const id = `compare:${a}v${b}`;
      if (seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        type: "compare_quantity",
        a,
        b,
        skills: ["number_sense.compare"],
        cpa: "concrete",
        promptAudio: `compare.${a}.${b}`,
        misconceptionTags: [...PRODUCIBLE_COMPARE["compare_quantity:default"]],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function compareVariants(): Activity[] {
  return [];
}
