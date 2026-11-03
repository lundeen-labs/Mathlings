import { describe, it, expect } from "vitest";
import {
  makeTenItems,
  tenFrameBuildItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  leapFrogItems,
  compareQuantityItems,
  tenFrameVariants,
  makeTenVariants,
  numberLineVariants,
  baseTenVariants,
  balanceVariants,
  compareVariants,
  factVariants,
} from ".";
import { assertMisconceptionTags } from "./testHelpers";
import type { Activity } from "../../core/types";
import { VARIANTS, kindKey } from "../../core/kind";
import { KIND_META } from "../kinds";
import { CONTENT } from "../index";

describe("generators", () => {
  it("every generator stamps misconceptionTags equal to the producible tags of the item's kind", () => {
    const families = [
      makeTenItems(),
      tenFrameBuildItems(),
      factRecallItems(),
      baseTenItems(),
      balanceEquationItems(),
      numberLineJumpItems(),
      leapFrogItems(),
      compareQuantityItems(),
    ];
    for (const family of families) assertMisconceptionTags(family);
  });

  it("gives every item its own copy of the tag list, so changing one item's tags changes no other", () => {
    const [a, b] = makeTenItems();
    expect(a.misconceptionTags).toEqual(b.misconceptionTags);
    expect(a.misconceptionTags).not.toBe(b.misconceptionTags);
  });

  // Each family's Wave 1a kinds arrive through its own variants(), empty until its package ships one.
  // Whatever a variants() returns must belong there: the family's own type, a variant word (never a
  // legacy default item), a kind that has shipped, an id that names its kind, and a place in CONTENT.
  const FAMILY_VARIANTS: [Activity["type"], () => Activity[]][] = [
    ["ten_frame_build", tenFrameVariants],
    ["make_ten", makeTenVariants],
    ["number_line_jump", numberLineVariants],
    ["base_ten_compose", baseTenVariants],
    ["balance_equation", balanceVariants],
    ["compare_quantity", compareVariants],
    ["fact_recall", factVariants],
  ];

  it("lists one variants() per activity type", () => {
    expect(FAMILY_VARIANTS.map(([type]) => type).sort()).toEqual(Object.keys(VARIANTS).sort());
  });

  it("each variants() returns only its family's shipped Wave 1a items, each one in CONTENT", () => {
    const inContent = new Set(CONTENT.map((item) => item.id));
    for (const [type, variants] of FAMILY_VARIANTS) {
      assertMisconceptionTags(variants());
      for (const item of variants()) {
        expect(item.type, item.id).toBe(type);
        expect(item.variant, item.id).toBeDefined();
        expect(KIND_META[kindKey(item)].pending, item.id).toBeUndefined();
        expect(item.id.startsWith(`${item.type}:${item.variant}-`), item.id).toBe(true); // `${type}:${variant}-${params}`
        expect(inContent.has(item.id), item.id).toBe(true);
      }
    }
  });
});
