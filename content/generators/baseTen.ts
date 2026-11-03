import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_BASE_TEN } from "../../player/diagnosers/baseTen";

/** The base-ten family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const BASE_TEN_KIND_META: Record<KindKeyOf<"base_ten_compose">, KindMeta> = {
  "base_ten_compose:default": { name: "Tower of Tens", row: 51 },
  "base_ten_compose:bundle": { name: "Bamboo Bundler", row: 52, pending: true },
};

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
      misconceptionTags: [...PRODUCIBLE_BASE_TEN["base_ten_compose:default"]],
    });
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function baseTenVariants(): Activity[] {
  return [];
}
