import type { Activity } from "../../core/types";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";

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
      misconceptionTags: PRODUCIBLE_TAGS.ten_frame_build,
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
        misconceptionTags: PRODUCIBLE_TAGS.ten_frame_build,
      });
    }
  }
  return items;
}
