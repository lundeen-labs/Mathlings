import { describe, it, expect } from "vitest";
import {
  makeTenItems,
  tenFrameBuildItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  compareQuantityItems,
} from "./generators";
import { activitySchema } from "./schema";

function assertAllValid(items: unknown[]) {
  for (const item of items) expect(() => activitySchema.parse(item)).not.toThrow();
}

function assertUniqueIds(items: { id: string }[]) {
  const ids = items.map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
}

describe("generators", () => {
  it("makeTenItems covers addends 1..9, all valid, unique ids", () => {
    const items = makeTenItems();
    expect(items).toHaveLength(9);
    assertAllValid(items);
    assertUniqueIds(items);
  });

  it("tenFrameBuildItems covers targets 1..20 with correct frame count", () => {
    const items = tenFrameBuildItems();
    expect(items).toHaveLength(20);
    assertAllValid(items);
    assertUniqueIds(items);
    const t13 = items.find((i) => i.id === "ten_frame_build:13");
    expect(t13).toBeDefined();
    if (t13 && t13.type === "ten_frame_build") expect(t13.frames).toBe(2);
  });

  it("factRecallItems are all additions within 20 and valid", () => {
    const items = factRecallItems();
    assertAllValid(items);
    assertUniqueIds(items);
    for (const item of items) {
      if (item.type === "fact_recall") {
        const [a, , b] = item.fact;
        expect(a + b).toBeLessThanOrEqual(20);
      }
    }
  });

  it("baseTenItems cover two-digit values and are valid", () => {
    const items = baseTenItems();
    assertAllValid(items);
    assertUniqueIds(items);
    for (const item of items) {
      if (item.type === "base_ten_compose") {
        expect(item.value).toBeGreaterThanOrEqual(11);
        expect(item.value).toBeLessThanOrEqual(99);
      }
    }
  });

  it("balanceEquationItems are valid equalities", () => {
    const items = balanceEquationItems();
    assertAllValid(items);
    assertUniqueIds(items);
  });

  it("numberLineJumpItems count on from 0 to targets 1..10", () => {
    const items = numberLineJumpItems();
    expect(items).toHaveLength(10);
    assertAllValid(items);
    assertUniqueIds(items);
    for (const item of items) {
      if (item.type === "number_line_jump") {
        expect(item.start).toBe(0);
        expect(item.target).toBeGreaterThanOrEqual(1);
        expect(item.target).toBeLessThanOrEqual(10);
        expect(item.skills).toContain("number_sense.count");
      }
    }
  });

  it("compareQuantityItems cover more/less/equal pairs within 0..10", () => {
    const items = compareQuantityItems();
    expect(items.length).toBeGreaterThan(0);
    assertAllValid(items);
    assertUniqueIds(items);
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
