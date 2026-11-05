import { describe, it, expect } from "vitest";
import type { Activity, ActivityOf, CpaLevel } from "./types";
import { ALL_KINDS, KIND_TIERS, RANGE_BANDS, VARIANTS, clampTier, kindKey, rangeBand, tiersFor, type KindKey } from "./kind";
import { CONTENT } from "../content/index";
import { KIND_META } from "../content/kinds";

/** The kinds that shipped before the kind model: each type's original kind, Barrel of Monkeys and Leap Frog. */
const LEGACY_KINDS: readonly KindKey[] = [
  ...(Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]).map((type) => `${type}:default` as KindKey),
  "ten_frame_build:chain",
  "number_line_jump:leap",
];

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };
const tf = (target: number, extra: Partial<ActivityOf<"ten_frame_build">> = {}): Activity => ({
  ...base,
  id: `tf-${target}`,
  type: "ten_frame_build",
  target,
  frames: target > 10 ? 2 : 1,
  ...extra,
});
const balance = (extra: Partial<ActivityOf<"balance_equation">>): Activity => ({
  ...base,
  id: "bal",
  type: "balance_equation",
  left: { left: 3, op: "+", right: 5 },
  right: { left: 5, op: "+", right: 3 },
  missing: "right",
  ...extra,
});

/** Wave 1b's eight kinds (contract wave-1b.md E2), declared by F3 and built by the family packages. */
const WAVE_1B: readonly KindKey[] = [
  "ten_frame_build:separate",
  "ten_frame_build:double",
  "ten_frame_build:story",
  "number_line_jump:count_on",
  "base_ten_compose:another_way",
  "balance_equation:true_false",
  "balance_equation:heavier",
  "compare_quantity:spots",
];

describe("VARIANTS", () => {
  it("declares every variant word through Wave 1b, per type: Wave 1a's in catalogue order, then Wave 1b's appended", () => {
    expect(VARIANTS).toEqual({
      ten_frame_build: ["chain", "scatter", "fill_to", "join", "separate", "double", "story"],
      number_line_jump: ["leap", "count_on_from", "decades", "count_back", "count_on"],
      make_ten: ["spill", "hidden"],
      base_ten_compose: ["bundle", "another_way"],
      balance_equation: ["turnaround", "any_slot", "true_false", "heavier"],
      compare_quantity: ["numerals", "spots"],
      fact_recall: ["within_5"],
    });
  });
});

describe("kindKey", () => {
  it("is the type's default kind when an item has no variant, and type:variant when it has one", () => {
    expect(kindKey(tf(7))).toBe("ten_frame_build:default");
    expect(kindKey(tf(7, { variant: "fill_to", prefill: 6 }))).toBe("ten_frame_build:fill_to");
    expect(kindKey(balance({ variant: "turnaround", unknown: "right" }))).toBe("balance_equation:turnaround");
  });

  it("files Barrel of Monkeys and Leap Frog under their own kinds and every other item under its default", () => {
    const byKind = new Map<string, string[]>();
    for (const item of CONTENT) byKind.set(kindKey(item), [...(byKind.get(kindKey(item)) ?? []), item.id]);
    expect(byKind.get("ten_frame_build:chain")).toHaveLength(8);
    expect(byKind.get("number_line_jump:leap")).toHaveLength(24);
    for (const id of byKind.get("ten_frame_build:chain") ?? []) expect(id).toMatch(/^ten_frame_build:chain-\d+$/);
    for (const id of byKind.get("number_line_jump:leap") ?? []) expect(id).toMatch(/^number_line_jump:leap-\d+-\d+$/);
    for (const item of CONTENT) {
      if (item.type === "ten_frame_build" && item.layout === "chain") expect(kindKey(item)).toBe("ten_frame_build:chain");
    }
    const defaults = [...byKind.keys()].filter((k) => k.endsWith(":default"));
    expect(defaults.sort()).toEqual(Object.keys(VARIANTS).map((t) => `${t}:default`).sort()); // all seven types ship a default kind
    // Every kind an item lands in is a declared kind, and one that has shipped. Wave 1a kinds join
    // this map as their packages ship them, so it is checked by membership, not by its size.
    for (const kind of byKind.keys()) {
      expect(ALL_KINDS, kind).toContain(kind);
      expect(KIND_META[kind as KindKey].pending, kind).toBeUndefined();
    }
  });
});

describe("ALL_KINDS", () => {
  it("lists each type's default kind then its variants, 30 kinds, once each", () => {
    expect(ALL_KINDS).toHaveLength(30);
    expect(new Set(ALL_KINDS).size).toBe(30);
    expect(ALL_KINDS.slice(0, 8)).toEqual([
      "ten_frame_build:default",
      "ten_frame_build:chain",
      "ten_frame_build:scatter",
      "ten_frame_build:fill_to",
      "ten_frame_build:join",
      "ten_frame_build:separate",
      "ten_frame_build:double",
      "ten_frame_build:story",
    ]);
    expect([...ALL_KINDS].sort()).toEqual(Object.keys(KIND_TIERS).sort());
    for (const kind of WAVE_1B) expect(ALL_KINDS, kind).toContain(kind);
  });

  it("keeps the 22 kinds before Wave 1b, and puts each type's Wave 1b kinds after its earlier ones", () => {
    expect(ALL_KINDS.filter((kind) => !WAVE_1B.includes(kind))).toHaveLength(22);
    for (const kind of WAVE_1B) {
      const type = kind.split(":")[0];
      const sameType = ALL_KINDS.filter((k) => k.startsWith(`${type}:`));
      const earlier = sameType.filter((k) => !WAVE_1B.includes(k));
      expect(sameType.indexOf(kind), kind).toBeGreaterThan(sameType.indexOf(earlier[earlier.length - 1]));
    }
  });
});

describe("rangeBand", () => {
  it("is the smallest band holding every number the item asks for", () => {
    expect(RANGE_BANDS).toEqual([5, 10, 20, 100, 1000]);
    expect(rangeBand(tf(5))).toBe(5);
    expect(rangeBand(tf(6))).toBe(10);
    expect(rangeBand(tf(4, { variant: "fill_to", prefill: 11 }))).toBe(20); // the prefill counts too
    expect(rangeBand(tf(20))).toBe(20);
  });

  it("measures each type by its own numbers", () => {
    const of = (id: string) => {
      const item = CONTENT.find((a) => a.id === id);
      if (item === undefined) throw new Error(`no ${id}`);
      return rangeBand(item);
    };
    expect(of("make_ten:3")).toBe(10); // the whole is ten
    expect(of("number_line_jump:0-4")).toBe(5);
    expect(of("number_line_jump:leap-5-11")).toBe(20);
    expect(of("base_ten:34")).toBe(100);
    expect(of("fact:7-3")).toBe(10);
    expect(rangeBand({ ...base, id: "m", type: "make_ten", variant: "hidden", whole: 5, addend: 2 })).toBe(5);
    expect(rangeBand({ ...base, id: "c", type: "compare_quantity", a: 3, b: 12 })).toBe(20);
    expect(rangeBand({ ...base, id: "f", type: "fact_recall", fact: [9, "+", 8] })).toBe(20); // the sum
    expect(rangeBand(balance({}))).toBe(10); // each side's value is 8
    expect(rangeBand({ ...base, id: "n", type: "number_line_jump", start: -3, target: 2 })).toBe(5); // size, not sign
  });

  it("puts every Which Is Heavier? item in the first band: its masses are never a number the child sees", () => {
    const heavier = balance({ variant: "heavier", left: 4, right: 1, objects: ["stone", "leaf"], ask: "heavier" });
    expect(rangeBand(heavier)).toBe(5);
    // Its masses would put nothing past 5 anyway; the rule is that they are not read at all.
    expect(rangeBand(balance({ variant: "heavier", left: 4, right: 4, objects: ["box", "sack"], ask: "lighter" }))).toBe(5);
    // Fair Seesaw? is banded by its sentence's numbers, as every other balance item is.
    expect(rangeBand(balance({ variant: "true_false", left: { left: 3, op: "+", right: 4 }, right: { left: 7, op: "+", right: 2 } }))).toBe(10);
  });

  it("bands Jaguar Spots by its target card and its biggest option card", () => {
    const spots = (a: number, b: number): Activity => ({ ...base, id: "s", type: "compare_quantity", variant: "spots", a, b });
    expect(rangeBand(spots(4, 5))).toBe(5);
    expect(rangeBand(spots(4, 6))).toBe(10); // a six-spot option card is past the first band
    expect(rangeBand(spots(8, 10))).toBe(10);
  });

  it("refuses an item past the largest band", () => {
    expect(() => rangeBand({ ...base, id: "big", type: "compare_quantity", a: 1001, b: 2 })).toThrow(/1000/);
  });

  it("gives every CONTENT item a band", () => {
    for (const item of CONTENT) expect(RANGE_BANDS).toContain(rangeBand(item));
  });
});

describe("tiersFor", () => {
  const ORDER: CpaLevel[] = ["concrete", "pictorial", "abstract"];

  it("gives every kind at least one tier, in CPA order", () => {
    for (const kind of ALL_KINDS) {
      const tiers = KIND_TIERS[kind];
      expect(tiers.length, kind).toBeGreaterThan(0);
      expect([...tiers], kind).toEqual(ORDER.filter((t) => tiers.includes(t)));
    }
  });

  it("keeps today's tiers for the kinds that shipped before Wave 1a: all three, except compare's one bunch of bananas", () => {
    for (const kind of LEGACY_KINDS) {
      expect(KIND_TIERS[kind], kind).toEqual(kind === "compare_quantity:default" ? ["concrete"] : ORDER);
    }
    // ...and every item of those kinds is played at exactly them. Wave 1a items have tiers of their
    // own (a scatter, a spill, an unknown minuend), so this looks only at the legacy kinds' items.
    const legacy = CONTENT.filter((item) => LEGACY_KINDS.includes(kindKey(item)));
    expect(legacy.length).toBeGreaterThan(0);
    for (const item of legacy) {
      expect(tiersFor(item), item.id).toEqual(item.type === "compare_quantity" ? ["concrete"] : ORDER);
    }
  });

  it("plays every item at a non-empty set of its own kind's tiers", () => {
    for (const item of CONTENT) {
      const tiers = tiersFor(item);
      expect(tiers.length, item.id).toBeGreaterThan(0);
      for (const tier of tiers) expect(KIND_TIERS[kindKey(item)], item.id).toContain(tier);
    }
  });

  it("stops a scatter count and a spill at pictorial", () => {
    expect(tiersFor(tf(7, { variant: "scatter", scatterSeed: 1 }))).toEqual(["concrete", "pictorial"]);
    expect(tiersFor({ ...base, id: "s", type: "make_ten", variant: "spill", whole: 7, addend: 3 })).toEqual(["concrete", "pictorial"]);
  });

  it("draws all three tiers for four Wave 1b kinds and stops the other four at pictorial", () => {
    expect(KIND_TIERS["ten_frame_build:separate"]).toEqual(ORDER);
    expect(KIND_TIERS["ten_frame_build:double"]).toEqual(ORDER);
    expect(KIND_TIERS["base_ten_compose:another_way"]).toEqual(ORDER);
    expect(KIND_TIERS["balance_equation:true_false"]).toEqual(ORDER);
    // A story's sentence names its operation; the pad cannot show a start; a weight has no number; a
    // numeral target is cardinality, not a quick look (core/kind.ts KIND_TIERS).
    for (const kind of ["ten_frame_build:story", "number_line_jump:count_on", "balance_equation:heavier", "compare_quantity:spots"] as const) {
      expect(KIND_TIERS[kind], kind).toEqual(["concrete", "pictorial"]);
    }
  });

  it("plays Pond Reflection on the board only for a double to ten written smaller first, and on the pad otherwise", () => {
    const double = (a: number, b: number): Activity => tf(a + b, { variant: "double", addends: [a, b] });
    expect(tiersFor(double(3, 3))).toEqual(ORDER); // a double to ten
    expect(tiersFor(double(3, 4))).toEqual(ORDER); // a near double, the smaller first: the board's picture
    expect(tiersFor(double(5, 5))).toEqual(ORDER); // ten fills the one frame
    expect(tiersFor(double(4, 3))).toEqual(["abstract"]); // the bigger first is the same picture as 3 + 4
    expect(tiersFor(double(5, 6))).toEqual(["abstract"]); // past ten: one frame cannot hold it
    expect(tiersFor(double(6, 6))).toEqual(["abstract"]);
    expect(tiersFor(double(10, 10))).toEqual(["abstract"]);
    expect(clampTier(double(4, 3), "concrete")).toBe("abstract"); // "show me with frogs" cannot draw it
    // The rule reads only Pond Reflection: a teen ten-frame of another kind keeps its tiers.
    expect(tiersFor(tf(14))).toEqual(ORDER);
  });

  it("plays an unknown minuend only as the sentence, and any other unknown operand at every tier", () => {
    const minuend = balance({ variant: "any_slot", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "left" });
    expect(tiersFor(minuend)).toEqual(["abstract"]);
    const subtrahend = balance({ variant: "any_slot", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "right" });
    expect(tiersFor(subtrahend)).toEqual(ORDER);
    expect(tiersFor(balance({ variant: "turnaround", unknown: "right" }))).toEqual(ORDER);
  });
});

describe("clampTier", () => {
  it("keeps a level the item has", () => {
    for (const level of ["concrete", "pictorial", "abstract"] as const) expect(clampTier(tf(7), level)).toBe(level);
  });

  it("moves a level the item lacks to the nearest tier it has", () => {
    const scatter = tf(7, { variant: "scatter", scatterSeed: 2 });
    expect(clampTier(scatter, "abstract")).toBe("pictorial");
    const story = tf(5, { variant: "story", prefill: 3 });
    expect(clampTier(story, "abstract")).toBe("pictorial"); // the nest, never the sentence
    const compare: Activity = { ...base, id: "c", type: "compare_quantity", a: 3, b: 5 };
    expect(clampTier(compare, "pictorial")).toBe("concrete");
    expect(clampTier(compare, "abstract")).toBe("concrete");
    const minuend = balance({ variant: "any_slot", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "left" });
    expect(clampTier(minuend, "concrete")).toBe("abstract"); // "show me with stones" cannot draw it
  });
});
