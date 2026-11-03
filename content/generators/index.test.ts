import { describe, it } from "vitest";
import {
  makeTenItems,
  tenFrameBuildItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  compareQuantityItems,
} from ".";
import { assertMisconceptionTags } from "./testHelpers";

describe("generators", () => {
  it("every generator stamps misconceptionTags equal to PRODUCIBLE_TAGS[type]", () => {
    const families = [
      makeTenItems(),
      tenFrameBuildItems(),
      factRecallItems(),
      baseTenItems(),
      balanceEquationItems(),
      numberLineJumpItems(),
      compareQuantityItems(),
    ];
    for (const family of families) assertMisconceptionTags(family);
  });
});
