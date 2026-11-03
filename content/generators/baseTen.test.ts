import { describe, it, expect } from "vitest";
import { baseTenItems } from "./baseTen";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("baseTenItems cover two-digit values and are valid", () => {
    const items = baseTenItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "base_ten_compose") {
        expect(item.value).toBeGreaterThanOrEqual(11);
        expect(item.value).toBeLessThanOrEqual(99);
      }
    }
  });
});
