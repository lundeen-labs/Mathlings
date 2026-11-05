import type { Activity, SkillId } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_MAKE_TEN } from "../../player/diagnosers/makeTen";

/** The make-ten family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const MAKE_TEN_KIND_META: Record<KindKeyOf<"make_ten">, KindMeta> = {
  "make_ten:default": { name: "Make Ten", row: 26, minItems: { count: 9, reason: "the nine complements of ten, one board each" } },
  "make_ten:spill": {
    name: "Coconut Spill",
    row: 32,
    // Fix-verify, 2026-11-05: a spill earned Bondi with every whole of 9 and 10 shown only by spills.
    supportOnly: {
      "operations.number_bonds_10":
        "any new split of the whole is right, so a lucky answer is one in two (SPILL_GUESS); the bond's range is shown by naming the hidden part (Under the Leaf)",
    },
  },
  "make_ten:hidden": { name: "Under the Leaf", row: 33 },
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
 * An Under the Leaf item's skills: its home skill first (so `regionOf` keeps it at Hammock Hollow), and a
 * whole of ten also trains making ten (contract F0.5 note "make_ten's second kind"): the child finds the
 * part that makes ten with the bananas in sight.
 */
function hiddenSkills(whole: number): SkillId[] {
  return whole === 10 ? ["operations.number_bonds_10", "fluency.make_ten"] : ["operations.number_bonds_10"];
}

/**
 * Under the Leaf (#33, K.OA.3): `whole` bananas in all, `addend` of them in sight and the rest under a
 * leaf; the child puts as many bananas on the leaf as are hiding. Every whole from 2 to 10 with every
 * hidden part, easiest first: the smaller whole, then the smaller hidden part (fewer counts on). The
 * small wholes start with the bananas, the bigger ones with the dots.
 */
function hiddenItems(): Activity[] {
  const items: Activity[] = [];
  for (let whole = 2; whole <= 10; whole++) {
    for (let hidden = 1; hidden < whole; hidden++) {
      const addend = whole - hidden;
      items.push({
        id: `make_ten:hidden-${whole}-${addend}`,
        type: "make_ten",
        variant: "hidden",
        whole,
        addend,
        skills: hiddenSkills(whole),
        cpa: whole <= 5 ? "concrete" : "pictorial",
        promptAudio: `make_ten.hidden.${whole}.${addend}`,
        misconceptionTags: [...PRODUCIBLE_MAKE_TEN["make_ten:hidden"]],
      });
    }
  }
  return items;
}

/**
 * Coconut Spill (#32, K.OA.3): `whole` coconuts split `addend` and `whole - addend` between two shells;
 * the child moves them to make the whole another way. A whole of 2 or 3 has only one split into two
 * parts, so the wholes run from 4 to 10, each with every shown split, easiest first by whole. The small
 * wholes start with the coconuts, the bigger ones with the dots (the kind stops at pictorial).
 */
function spillItems(): Activity[] {
  const items: Activity[] = [];
  for (let whole = 4; whole <= 10; whole++) {
    for (let addend = 1; addend < whole; addend++) {
      items.push({
        id: `make_ten:spill-${whole}-${addend}`,
        type: "make_ten",
        variant: "spill",
        whole,
        addend,
        // Number bonds only: a spill names no part and finds no complement, so even a whole of ten is no
        // evidence of making ten (wave review, 2026-11-04).
        skills: ["operations.number_bonds_10"],
        cpa: whole <= 6 ? "concrete" : "pictorial",
        promptAudio: `make_ten.spill.${whole}.${addend}`,
        misconceptionTags: [...PRODUCIBLE_MAKE_TEN["make_ten:spill"]],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged: Under the Leaf, then Coconut Spill.
 */
export function makeTenVariants(): Activity[] {
  return [...hiddenItems(), ...spillItems()];
}
