import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_TEN_FRAME } from "../../player/diagnosers/tenFrame";

/**
 * The ten-frame family's kinds, by their catalogue names (`docs/curriculum/architecture.md` §4). A
 * pending kind is declared but not built: it has no items, and `validateContent` rejects an item of
 * it. The family package clears `pending` when the kind ships its items, diagnosis, hints and copy.
 */
export const TEN_FRAME_KIND_META: Record<KindKeyOf<"ten_frame_build">, KindMeta> = {
  "ten_frame_build:default": { name: "Fill the Basket", row: 1, minItems: { count: 20, reason: "one board per count, 1 to 20" } },
  "ten_frame_build:chain": { name: "Barrel of Monkeys", row: 2, minItems: { count: 8, reason: "two chains of five hold 3 to 10 monkeys" } },
  "ten_frame_build:scatter": { name: "Firefly Count", row: 3, pending: true },
  "ten_frame_build:fill_to": { name: "One More Banana", row: 4, pending: true },
  "ten_frame_build:join": { name: "Hop On the Log", row: 30, pending: true },
};

export function tenFrameBuildItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 1; target <= 20; target++) {
    items.push({
      id: `ten_frame_build:${target}`,
      type: "ten_frame_build",
      target,
      frames: target > 10 ? 2 : 1,
      // Building small quantities is the root counting skill; 6-10 is cardinality;
      // >10 seeds teen place value. The root must carry content or a brand-new
      // learner has nothing unlocked to start on.
      skills: target <= 5 ? ["number_sense.count"] : target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"],
      cpa: "concrete",
      promptAudio: `build.${target}`,
      misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:default"]],
    });
    // Barrel of Monkeys, beside the banana basket at the same size: the same count, built as two
    // chains of five monkeys hooked from a branch (Banana Grove's own game).
    if (target >= 3 && target <= 10) {
      items.push({
        id: `ten_frame_build:chain-${target}`,
        type: "ten_frame_build",
        variant: "chain",
        target,
        frames: 1,
        layout: "chain",
        skills: target <= 5 ? ["number_sense.count"] : ["number_sense.cardinality"],
        cpa: "concrete",
        promptAudio: `chain.${target}`,
        misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:chain"]],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function tenFrameVariants(): Activity[] {
  return [];
}
