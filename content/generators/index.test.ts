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

  it("has no Wave 1a kind items yet: every family's variants() is empty until its kind ships", () => {
    for (const variants of [tenFrameVariants, makeTenVariants, numberLineVariants, baseTenVariants, balanceVariants, compareVariants, factVariants]) {
      expect(variants()).toEqual([]);
    }
  });
});
