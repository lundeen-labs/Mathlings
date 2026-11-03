import { describe, it, expect } from "vitest";
import { factRecallItems } from "./fact";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("factRecallItems are all additions and subtractions within 20 and valid", () => {
    const items = factRecallItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    for (const item of items) {
      if (item.type === "fact_recall") {
        const [a, op, b] = item.fact;
        if (op === "+") {
          expect(a + b).toBeLessThanOrEqual(20);
        } else {
          expect(a - b).toBeGreaterThanOrEqual(0);
          expect(a).toBeLessThanOrEqual(20);
        }
      }
    }
  });
});
