import { describe, it, expect } from "vitest";
import { tenFrameBuildItems } from "./tenFrame";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";

describe("generators", () => {
  it("tenFrameBuildItems covers targets 1..20 with correct frame count", () => {
    const items = tenFrameBuildItems();
    // 20 basket and crate builds, plus Barrel of Monkeys chains for 3 to 10.
    expect(items).toHaveLength(28);
    expect(items.filter((i) => i.type === "ten_frame_build" && i.layout === "chain").map((i) => i.type === "ten_frame_build" && i.target)).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
    assertAllValid(items);
    assertUniqueIds(items);
    assertMisconceptionTags(items);
    const t13 = items.find((i) => i.id === "ten_frame_build:13");
    expect(t13).toBeDefined();
    if (t13 && t13.type === "ten_frame_build") expect(t13.frames).toBe(2);
  });
});
