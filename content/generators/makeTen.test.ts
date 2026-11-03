import { describe, it, expect } from "vitest";
import { makeTenItems } from "./makeTen";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("makeTenItems covers addends 1..9, all valid, unique ids", () => {
    const items = makeTenItems();
    expect(items).toHaveLength(9);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
  });
});
