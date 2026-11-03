import { describe, it, expect } from "vitest";
import { numberLineJumpItems } from "./numberLine";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("numberLineJumpItems covers targets 1..10 with various start points", () => {
    const items = numberLineJumpItems();
    expect(items).toHaveLength(59);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "number_line_jump") {
        expect(item.start).toBeGreaterThanOrEqual(0);
        expect(item.target).toBeGreaterThanOrEqual(0);
        expect(item.target).toBeLessThanOrEqual(10);
        expect(item.skills).toContain("number_sense.count");
      }
    }
  });
});
