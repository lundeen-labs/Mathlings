import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_BASE_TEN } from "../../player/diagnosers/baseTen";

/** The base-ten family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const BASE_TEN_KIND_META: Record<KindKeyOf<"base_ten_compose">, KindMeta> = {
  "base_ten_compose:default": { name: "Tower of Tens", row: 51 },
  "base_ten_compose:bundle": { name: "Bamboo Bundler", row: 52 },
  // Wave 1b (contract wave-1b.md E2): declared by the foundation, built by the family package.
  "base_ten_compose:another_way": { name: "Another Way to Build", row: 53, pending: true },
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
 * Bamboo Bundler at Tower Cliffs (#52; K.NBT.1, 1.NBT.2a): build 10 to 33 from loose bamboo sticks
 * only. The tray has no tens (`supply.rods` 0), so every ten is ten sticks tied into a bundle in the
 * Ones zone, the unitising the kind teaches. It holds a few more sticks than the number (3 to 6, by
 * the number), so the child counts out the right amount instead of using them all. Easiest first:
 * one bundle (10 to 19, the teen numbers), then two and three bundles (`two_digit`).
 */
function bundleItems(): Activity[] {
  const items: Activity[] = [];
  for (let value = 10; value <= 33; value++) {
    items.push({
      id: `base_ten_compose:bundle-${value}`,
      type: "base_ten_compose",
      variant: "bundle",
      value,
      supply: { rods: 0, units: value + 3 + (value % 4) },
      skills: value < 20 ? ["place_value.teen"] : ["place_value.two_digit"],
      // Tying real sticks first; the bigger numbers are drawn as squares joined into sticks.
      cpa: value < 25 ? "concrete" : "pictorial",
      promptAudio: `bundle.${value}`,
      misconceptionTags: [...PRODUCIBLE_BASE_TEN["base_ten_compose:bundle"]],
    });
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged.
 */
export function baseTenVariants(): Activity[] {
  return bundleItems();
}
