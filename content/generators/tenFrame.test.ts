import { describe, it, expect } from "vitest";
import { FIREFLY_LAYOUTS, TEN_FRAME_KIND_META, tenFrameBuildItems, tenFrameVariants } from "./tenFrame";
import { assertAllValid, assertMisconceptionTags, assertUniqueIds } from "./testHelpers";
import { checkId, checkKind, validateContent } from "../index";
import { ITEM_FLOOR } from "../kinds";
import { kindKey, rangeBand, tiersFor } from "../../core/kind";
import type { Activity, ActivityOf } from "../../core/types";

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

type TenFrame = ActivityOf<"ten_frame_build">;
const variants = tenFrameVariants() as TenFrame[];
const ofKind = (variant: "scatter" | "fill_to" | "join") => variants.filter((i) => i.variant === variant);

describe("tenFrameVariants: the Wave 1a ten-frame kinds", () => {
  it("are only the three kinds, none of them pending any more", () => {
    expect(new Set(variants.map((i) => kindKey(i)))).toEqual(
      new Set(["ten_frame_build:scatter", "ten_frame_build:fill_to", "ten_frame_build:join"]),
    );
    for (const kind of ["ten_frame_build:scatter", "ten_frame_build:fill_to", "ten_frame_build:join"] as const) {
      expect(TEN_FRAME_KIND_META[kind].pending, kind).toBeUndefined();
      expect(TEN_FRAME_KIND_META[kind].minItems, kind).toBeUndefined(); // no lowered floor
    }
  });

  it("gives each kind at least the item floor", () => {
    for (const v of ["scatter", "fill_to", "join"] as const) expect(ofKind(v).length, v).toBeGreaterThanOrEqual(ITEM_FLOOR);
    expect(ofKind("scatter")).toHaveLength(9 * FIREFLY_LAYOUTS);
    expect(ofKind("fill_to")).toHaveLength(37);
    expect(ofKind("join")).toHaveLength(45);
  });

  it("are valid content: the schema, the kind rules, the id rule, and the whole validateContent pass", () => {
    assertAllValid(variants);
    assertUniqueIds(variants);
    assertMisconceptionTags(variants);
    for (const item of variants) {
      expect(() => checkKind(item), item.id).not.toThrow();
      expect(() => checkId(item), item.id).not.toThrow();
    }
    expect(() => validateContent([...tenFrameBuildItems(), ...variants])).not.toThrow();
  });

  it("names each id ${type}:${variant}-${parameters}", () => {
    for (const i of ofKind("scatter")) expect(i.id).toMatch(new RegExp(`^ten_frame_build:scatter-${i.target}-[1-${FIREFLY_LAYOUTS}]$`));
    for (const i of ofKind("fill_to")) expect(i.id).toBe(`ten_frame_build:fill_to-${i.prefill}-${i.target}`);
    for (const i of ofKind("join")) expect(i.id).toBe(`ten_frame_build:join-${i.prefill}-${i.target}`);
  });

  it("puts the home skill first", () => {
    for (const i of ofKind("scatter")) expect(i.skills).toEqual(["number_sense.cardinality"]);
    for (const i of ofKind("fill_to")) expect(i.skills).toEqual(["number_sense.one_more_less"]);
    for (const i of ofKind("join")) expect(i.skills).toEqual(["operations.join_separate_10"]); // no story-problem evidence without "how many now?"
  });

  it("orders each kind's ladder easiest first: its range bands never go down", () => {
    for (const v of ["scatter", "fill_to", "join"] as const) {
      const bands = ofKind(v).map((i) => rangeBand(i));
      expect(bands, v).toEqual([...bands].sort((a, b) => a - b));
    }
    // inside a kind, the numbers climb too
    const scatterTargets = ofKind("scatter").map((i) => i.target);
    expect(scatterTargets).toEqual([...scatterTargets].sort((a, b) => a - b));
    const joinTargets = ofKind("join").map((i) => i.target);
    expect(joinTargets).toEqual([...joinTargets].sort((a, b) => a - b));
  });

  it("Firefly Count: 2 to 10 fireflies in one frame, each total in three scatters with their own seed", () => {
    const items = ofKind("scatter");
    expect(new Set(items.map((i) => i.target))).toEqual(new Set([2, 3, 4, 5, 6, 7, 8, 9, 10]));
    for (const i of items) {
      expect(i.frames).toBe(1);
      expect(i.prefill).toBeUndefined();
      expect(i.scatterSeed).toBeDefined();
    }
    expect(new Set(items.map((i) => i.scatterSeed)).size).toBe(items.length);
  });

  it("One More Banana: one more or one less than the start, to 5, to 10, then to 20, one more first in a band", () => {
    const items = ofKind("fill_to");
    for (const i of items) {
      expect(Math.abs(i.target - (i.prefill ?? -99))).toBe(1);
      expect(i.frames).toBe(Math.max(i.target, i.prefill ?? 0) >= 10 ? 2 : 1);
      expect(i.scatterSeed).toBeUndefined();
    }
    // a band's one-more items all come before its one-less items
    const band5 = items.filter((i) => rangeBand(i) === 5).map((i) => (i.target > (i.prefill ?? 0) ? "+" : "-"));
    expect(band5).toEqual(["+", "+", "+", "+", "-", "-", "-", "-"]);
    // a basket that starts full is never asked to grow nor shrink with nothing to add: 20 to 19 is left out
    expect(items.some((i) => i.prefill === 20)).toBe(false);
    // whenever the item asks for one more, the board has a free banana to add
    for (const i of items) expect(i.frames * 10).toBeGreaterThan(i.prefill ?? 0);
  });

  it("Hop On the Log: every 1 <= start < total <= 10, smallest hop first inside a total", () => {
    const items = ofKind("join");
    const pairs = items.map((i) => [i.prefill ?? 0, i.target]);
    const want: number[][] = [];
    for (let t = 2; t <= 10; t++) for (let a = 1; a < t; a++) want.push([t - a, t]);
    expect(pairs).toEqual(want);
  });

  it("authors each item at a tier its kind draws, and reaches the sentence on the bigger rungs", () => {
    for (const i of variants) expect(tiersFor(i), i.id).toContain(i.cpa);
    for (const i of ofKind("scatter")) expect(i.cpa).toBe("concrete"); // a scattered count stops at pictorial
    for (const i of ofKind("fill_to")) expect(i.cpa).toBe(Math.max(i.target, i.prefill ?? 0) > 10 ? "pictorial" : "concrete");
    for (const i of ofKind("join")) expect(i.cpa).toBe(i.target >= 8 ? "pictorial" : "concrete");
  });

  it("is deterministic", () => {
    expect(tenFrameVariants()).toEqual(tenFrameVariants());
  });

  it("each kind's items keep their own fields only (a stray field fails the kind rules)", () => {
    const join = ofKind("join")[0];
    expect(() => checkKind({ ...join, scatterSeed: 3 } as Activity)).toThrow(/scatterSeed/);
    const scatter = ofKind("scatter")[0];
    expect(() => checkKind({ ...scatter, prefill: 1 } as Activity)).toThrow(/prefill/);
  });
});
