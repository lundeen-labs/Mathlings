import { describe, it, expect } from "vitest";
import { compareQuantityItems } from "./compare";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("compareQuantityItems cover more/less/equal pairs within 0..10", () => {
    const items = compareQuantityItems();
    expect(items.length).toBeGreaterThan(0);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    let more = 0;
    let less = 0;
    let equal = 0;
    for (const item of items) {
      if (item.type === "compare_quantity") {
        expect(item.a).toBeGreaterThanOrEqual(0);
        expect(item.a).toBeLessThanOrEqual(10);
        expect(item.b).toBeGreaterThanOrEqual(0);
        expect(item.b).toBeLessThanOrEqual(10);
        expect(item.skills).toContain("number_sense.compare");
        if (item.a > item.b) more++;
        else if (item.a < item.b) less++;
        else equal++;
      }
    }
    // The curated spread must exercise all three comparison outcomes.
    expect(more).toBeGreaterThan(0);
    expect(less).toBeGreaterThan(0);
    expect(equal).toBeGreaterThan(0);
  });
});
