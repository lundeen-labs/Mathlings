import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_MAKE_TEN } from "../../player/diagnosers/makeTen";

/** The make-ten family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const MAKE_TEN_KIND_META: Record<KindKeyOf<"make_ten">, KindMeta> = {
  "make_ten:default": { name: "Make Ten", row: 26, minItems: { count: 9, reason: "the nine complements of ten, one board each" } },
  "make_ten:spill": { name: "Coconut Spill", row: 32, pending: true },
  "make_ten:hidden": { name: "Under the Leaf", row: 33, pending: true },
};

export function makeTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let addend = 1; addend <= 9; addend++) {
    items.push({
      id: `make_ten:${addend}`,
      type: "make_ten",
      addend,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: `make_ten.${addend}`,
      misconceptionTags: [...PRODUCIBLE_MAKE_TEN["make_ten:default"]],
    });
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function makeTenVariants(): Activity[] {
  return [];
}
