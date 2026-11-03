import type { Activity } from "../../core/types";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";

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
      misconceptionTags: PRODUCIBLE_TAGS.make_ten,
    });
  }
  return items;
}
