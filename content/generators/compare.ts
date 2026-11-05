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
  "compare_quantity:numerals": { name: "Number Showdown", row: 15 },
  // Wave 1b (contract wave-1b.md E2): declared by the foundation, built by the family package.
  "compare_quantity:spots": { name: "Jaguar Spots", row: 6, pending: true },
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
 * Number Showdown at Jaguar Rocks (#15, K.CC.7): two numerals from 1 to 10, choose the bigger, or
 * say they are the same. Pairs a ten-frame's width apart or less: for each smaller number, one 4,
 * 2 and 1 bigger (a clear call, then closer ones), and three pairs that are the same. The bigger
 * number takes turns being on the left and the right. Easiest first: numbers to 5, then to 10; within
 * each, the clear calls first and the same pair last.
 */
function numeralsItems(): Activity[] {
  const pairs: [number, number][] = [];
  for (let lo = 1; lo <= 9; lo++) for (const d of [4, 2, 1]) if (lo + d <= 10) pairs.push([lo, lo + d]);
  for (const n of [3, 6, 9]) pairs.push([n, n]);
  const band = ([, hi]: [number, number]) => (hi <= 5 ? 0 : 1);
  pairs.sort((x, y) => band(x) - band(y) || y[1] - y[0] - (x[1] - x[0]) || x[1] - y[1] || x[0] - y[0]);
  return pairs.map(([lo, hi], i) => {
    const [a, b] = i % 2 === 0 ? [hi, lo] : [lo, hi];
    return {
      id: `compare_quantity:numerals-${a}v${b}`,
      type: "compare_quantity",
      variant: "numerals",
      a,
      b,
      skills: ["number_sense.compare_numerals", "number_sense.compare"],
      // The kind is the compare concept's written-numeral step (K.CC.7; Bigger Bunch is its concrete
      // board), so the numerals stand alone as soon as they can: dots under them to 5, the bare
      // numerals to 10. A miss reveals the dots beneath, and the drop to concrete brings bananas.
      cpa: hi <= 5 ? "pictorial" : "abstract",
      promptAudio: `numerals.${a}.${b}`,
      misconceptionTags: [...PRODUCIBLE_COMPARE["compare_quantity:numerals"]],
    };
  });
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged.
 */
export function compareVariants(): Activity[] {
  return numeralsItems();
}
