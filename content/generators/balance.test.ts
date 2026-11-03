import { describe, it, expect } from "vitest";
import { balanceEquationItems } from "./balance";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("balanceEquationItems are valid equalities", () => {
    const items = balanceEquationItems();
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    expect(items.length).toBe(50); // 25 addition combinations * 2 (left/right missing)
  });
});
