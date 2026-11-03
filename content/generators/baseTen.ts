import type { Activity } from "../../core/types";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";

export function baseTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let value = 11; value <= 99; value++) {
    items.push({
      id: `base_ten:${value}`,
      type: "base_ten_compose",
      value,
      skills: ["place_value.two_digit"],
      cpa: "concrete",
      promptAudio: `compose.${value}`,
      misconceptionTags: PRODUCIBLE_TAGS.base_ten_compose,
    });
  }
  return items;
}
