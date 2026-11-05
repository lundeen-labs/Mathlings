/**
 * Wave 1b's cross-item content rules (contract `docs/curriculum/delivery/wave-1b.md` §3.1 F3, from E8,
 * E9, E10, E12, E13 and E14): the shares and orders over all of one kind's items that no single item's
 * `checkKind` can see, so that no shortcut ("always say it balances", "always the lower side", "never
 * the card that looks like Sage's", "always start on the first number") is right often enough to pass
 * for the skill.
 *
 * Each rule is a function of a kind's items (and the pool its ladders come from) that lists what it
 * breaks. Run on CONTENT, a rule is vacuous while its kind has no items and binding from the package's
 * first items; run on hand-made sets, each rule is shown to catch the break it names. F-owned (R-RATCHET):
 * a package that cannot meet a rule reports it, and INT decides.
 */

import { describe, it, expect } from "vitest";
import { kindKey, tiersFor, type KindKey } from "../core/kind";
import type { Activity, ActivityOf, CpaLevel, Expr, SpotForm, SpotOption } from "../core/types";
import { rangeShown, skillLadders, type Solved } from "../mastery/evidence";
import { CONTENT } from "./index";

/** Where a ladder's hardest third starts, as `mastery/evidence.ts` reads it (pinned to `rangeShown` below). */
const hardFrom = (length: number): number => Math.floor(((length - 1) * 2) / 3);

/**
 * The items of a kind in the hardest third of their home skill's ladder (their first skill: the ladder
 * the kind masters), the ladders sorted over `pool` as the selector sorts them (`skillLadders`).
 */
function hardestThird<A extends Activity>(items: readonly A[], pool: readonly Activity[]): A[] {
  const ladders = skillLadders(pool);
  return items.filter((item) => {
    const ladder = ladders.get(item.skills[0]) ?? [];
    return ladder.indexOf(item.id) >= hardFrom(ladder.length);
  });
}

/** `part` of `whole` as a share in [0, 1]; a rule over no items checks nothing. */
const share = (part: number, whole: number): number => part / whole;
const pct = (x: number): string => `${Math.round(x * 100)}%`;
const within = (x: number, low: number, high: number): boolean => x >= low - 1e-9 && x <= high + 1e-9;

function sideValue(side: Expr): number {
  return typeof side === "number" ? side : side.op === "+" ? side.left + side.right : side.left - side.right;
}

/** Fair Seesaw? (E8): true sentences 30-40% of the items; the false ones split left and right within one. */
function trueFalseRule(items: readonly ActivityOf<"balance_equation">[]): string[] {
  if (items.length === 0) return [];
  const balanced = items.filter((i) => sideValue(i.left) === sideValue(i.right)).length;
  const leftDown = items.filter((i) => sideValue(i.left) > sideValue(i.right)).length;
  const rightDown = items.filter((i) => sideValue(i.left) < sideValue(i.right)).length;
  const out: string[] = [];
  if (!within(share(balanced, items.length), 0.3, 0.4)) out.push(`true sentences are ${pct(share(balanced, items.length))} of the items, not 30-40%`);
  if (Math.abs(leftDown - rightDown) > 1) out.push(`false sentences go down on the left ${leftDown} times and on the right ${rightDown}: split them within one`);
  return out;
}

/** Whether a Which Is Heavier? item compares two closed containers (`core/objects.ts`; never one of each, `checkKind`). */
const isContainerPair = (item: ActivityOf<"balance_equation">): boolean => ["basket", "sack", "box"].includes(item.objects?.[0] ?? "");

/**
 * Which Is Heavier? (E9): containers at least half the items and every item of the hardest third; the
 * "heavier" and "lighter" asks each at least 35%; same-mass pairs 20-30%.
 */
function heavierRule(items: readonly ActivityOf<"balance_equation">[], pool: readonly Activity[]): string[] {
  if (items.length === 0) return [];
  const n = items.length;
  const out: string[] = [];
  const containers = items.filter(isContainerPair).length;
  if (share(containers, n) < 0.5) out.push(`containers are ${pct(share(containers, n))} of the items, under half`);
  const named = hardestThird(items, pool).filter((i) => !isContainerPair(i)).map((i) => i.id);
  if (named.length > 0) out.push(`the hardest third holds named objects, which world knowledge can answer: ${named.join(", ")}`);
  for (const ask of ["heavier", "lighter"] as const) {
    const asked = items.filter((i) => i.ask === ask).length;
    if (share(asked, n) < 0.35) out.push(`"${ask}" is asked on ${pct(share(asked, n))} of the items, under 35%`);
  }
  const same = items.filter((i) => i.left === i.right).length;
  if (!within(share(same, n), 0.2, 0.3)) out.push(`same-mass pairs are ${pct(share(same, n))} of the items, not 20-30%`);
  return out;
}

/** Jaguar Spots (E10): the right card is in the target's own form, in another arrangement, on 20-35% of the items. */
function spotsRule(items: readonly ActivityOf<"compare_quantity">[]): string[] {
  if (items.length === 0) return [];
  const sameLook = items.filter((i) => i.options?.find((o) => o.count === i.a)?.form === i.targetForm).length;
  const s = share(sameLook, items.length);
  return within(s, 0.2, 0.35) ? [] : [`the right card is in the target's form on ${pct(s)} of the items, not 20-35%`];
}

/** Count On From the Bigger (E14): the hardest third holds both orders, the bigger first and the smaller first, each at least a third of it. */
function countOnRule(items: readonly ActivityOf<"number_line_jump">[], pool: readonly Activity[]): string[] {
  const hard = hardestThird(items, pool);
  if (hard.length === 0) return [];
  const out: string[] = [];
  const biggerFirst = hard.filter((i) => i.start > (i.step ?? 0)).length;
  const smallerFirst = hard.filter((i) => i.start < (i.step ?? 0)).length;
  if (share(biggerFirst, hard.length) < 1 / 3) out.push(`the hardest third has the bigger number first in ${biggerFirst} of ${hard.length}`);
  if (share(smallerFirst, hard.length) < 1 / 3) out.push(`the hardest third has the smaller number first in ${smallerFirst} of ${hard.length}`);
  return out;
}

/** Nest Story (E12): add-to and take-from stories each at least 40% of the items. */
function storyRule(items: readonly ActivityOf<"ten_frame_build">[]): string[] {
  if (items.length === 0) return [];
  const out: string[] = [];
  const add = items.filter((i) => i.target > (i.prefill ?? 0)).length;
  const take = items.filter((i) => i.target < (i.prefill ?? 0)).length;
  if (share(add, items.length) < 0.4) out.push(`add-to stories are ${pct(share(add, items.length))} of the items, under 40%`);
  if (share(take, items.length) < 0.4) out.push(`take-from stories are ${pct(share(take, items.length))} of the items, under 40%`);
  return out;
}

/**
 * Pond Reflection (E13): an item played on the board (any tier but the pad) is written smaller first, the
 * one order the bank-and-pond picture has. `tiers` is `tiersFor` (its pad-only rule keeps this true); the
 * hand-made test passes a rule without it to show the break is caught.
 */
function doubleRule(items: readonly ActivityOf<"ten_frame_build">[], tiers: (a: Activity) => readonly CpaLevel[] = tiersFor): string[] {
  return items
    .filter((i) => tiers(i).some((t) => t !== "abstract") && (i.addends?.[0] ?? 0) > (i.addends?.[1] ?? 0))
    .map((i) => `${i.id} is on the board written bigger first`);
}

const ofKind = <T extends Activity["type"]>(kind: KindKey, type: T, pool: readonly Activity[]): ActivityOf<T>[] =>
  pool.filter((item): item is ActivityOf<T> => item.type === type && kindKey(item) === kind);

describe("Wave 1b's cross-item content rules, over CONTENT (vacuous until a kind has items)", () => {
  it("Fair Seesaw?: true sentences 30-40%, false ones split within one", () => {
    expect(trueFalseRule(ofKind("balance_equation:true_false", "balance_equation", CONTENT))).toEqual([]);
  });

  it("Which Is Heavier?: containers half or more and all of the hardest third, each ask 35% or more, same pairs 20-30%", () => {
    expect(heavierRule(ofKind("balance_equation:heavier", "balance_equation", CONTENT), CONTENT)).toEqual([]);
  });

  it("Jaguar Spots: the right card in the target's form on 20-35% of the items", () => {
    expect(spotsRule(ofKind("compare_quantity:spots", "compare_quantity", CONTENT))).toEqual([]);
  });

  it("Count On From the Bigger: both orders in the hardest third, each a third of it or more", () => {
    expect(countOnRule(ofKind("number_line_jump:count_on", "number_line_jump", CONTENT), CONTENT)).toEqual([]);
  });

  it("Nest Story: add-to and take-from each 40% or more", () => {
    expect(storyRule(ofKind("ten_frame_build:story", "ten_frame_build", CONTENT))).toEqual([]);
  });

  it("Pond Reflection: every board item written smaller first", () => {
    expect(doubleRule(ofKind("ten_frame_build:double", "ten_frame_build", CONTENT))).toEqual([]);
  });
});

describe("Wave 1b's cross-item content rules catch what they name (hand-made sets)", () => {
  const b = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

  it("reads the hardest third exactly as rangeShown does", () => {
    for (let length = 6; length <= 30; length++) {
      const ids = Array.from({ length }, (_, i) => `x${i}`);
      const ladders = new Map([["s", ids]]);
      for (let i = 3; i < length; i++) {
        const solved: Solved = new Map([["s", new Set([ids[0], ids[1], ids[2], ids[i]])]]);
        expect(rangeShown("s", solved, ladders), `${length} items, item ${i}`).toBe(i >= hardFrom(length));
      }
    }
  });

  describe("Fair Seesaw?", () => {
    const sentence = (i: number, left: number, right: number): ActivityOf<"balance_equation"> => ({
      ...b,
      id: `balance_equation:true_false-${i}`,
      type: "balance_equation",
      variant: "true_false",
      left: { left: left - 1, op: "+", right: 1 },
      right,
      missing: "right",
    });
    const set = (balanced: number, leftDown: number, rightDown: number) => [
      ...Array.from({ length: balanced }, (_, i) => sentence(i, 5, 5)),
      ...Array.from({ length: leftDown }, (_, i) => sentence(100 + i, 6, 4)),
      ...Array.from({ length: rightDown }, (_, i) => sentence(200 + i, 3, 7)),
    ];

    it("passes 3 true sentences in 10 with the false ones split 4 and 3", () => {
      expect(trueFalseRule(set(3, 4, 3))).toEqual([]);
      expect(trueFalseRule(set(4, 3, 3))).toEqual([]);
    });

    it("catches too few or too many true sentences, and false ones all on one side", () => {
      expect(trueFalseRule(set(2, 4, 4)).join()).toMatch(/true sentences are 20%/); // "it does not balance" would pass
      expect(trueFalseRule(set(5, 3, 2)).join()).toMatch(/true sentences are 50%/); // "it balances" would pass
      expect(trueFalseRule(set(3, 5, 2)).join()).toMatch(/on the left 5 times and on the right 2/);
    });
  });

  describe("Which Is Heavier?", () => {
    const pair = (i: number, objects: [string, string], left: number, right: number, ask: "heavier" | "lighter"): ActivityOf<"balance_equation"> => ({
      ...b,
      id: `balance_equation:heavier-${i}`,
      type: "balance_equation",
      variant: "heavier",
      skills: ["measurement.attributes"],
      left,
      right,
      missing: "right",
      objects,
      ask,
    });
    // Authored easiest first (every item is in the first band, so this is the ladder): four named pairs, then containers.
    const good = (): ActivityOf<"balance_equation">[] => [
      pair(0, ["coconut", "leaf"], 3, 1, "heavier"),
      pair(1, ["feather", "stone"], 1, 4, "lighter"),
      pair(2, ["banana", "pineapple"], 2, 3, "heavier"),
      pair(3, ["stone", "nut"], 4, 1, "lighter"),
      pair(4, ["box", "sack"], 3, 1, "heavier"),
      pair(5, ["basket", "box"], 2, 2, "lighter"),
      pair(6, ["sack", "basket"], 1, 4, "heavier"),
      pair(7, ["box", "basket"], 3, 3, "heavier"),
      pair(8, ["sack", "box"], 4, 2, "lighter"),
      pair(9, ["basket", "sack"], 1, 3, "lighter"),
    ];

    it("passes containers on 6 of 10 and the whole hardest third, asks split 5 and 5, two same pairs", () => {
      expect(heavierRule(good(), good())).toEqual([]);
    });

    it("catches too few containers, a named pair in the hardest third, a lopsided ask and the same-pair share", () => {
      const fewBoxes = good().map((item, i) => (i === 4 || i === 6 ? { ...item, objects: ["coconut", "leaf"] as [string, string], left: 3, right: 1 } : item));
      expect(heavierRule(fewBoxes, fewBoxes).join()).toMatch(/containers are 40% of the items, under half/);
      const namedLate = good().map((item, i) => (i === 9 ? { ...item, objects: ["leaf", "coconut"] as [string, string], left: 1, right: 3 } : item));
      expect(heavierRule(namedLate, namedLate).join()).toMatch(/hardest third holds named objects.*heavier-9/);
      const mostlyHeavier = good().map((item, i) => (i >= 7 ? { ...item, ask: "heavier" as const } : item));
      expect(heavierRule(mostlyHeavier, mostlyHeavier).join()).toMatch(/"lighter" is asked on 30%/);
      const oneSame = good().map((item, i) => (i === 7 ? { ...item, right: 1 } : item));
      expect(heavierRule(oneSame, oneSame).join()).toMatch(/same-mass pairs are 10%/);
      const manySame = good().map((item, i) => (i === 4 || i === 6 ? { ...item, left: 2, right: 2 } : item));
      expect(heavierRule(manySame, manySame).join()).toMatch(/same-mass pairs are 40%/);
    });
  });

  describe("Jaguar Spots", () => {
    const card = (count: number, form: SpotForm, seed = count): SpotOption => ({ count, form, seed });
    const item = (i: number, sameLook: boolean): ActivityOf<"compare_quantity"> => ({
      ...b,
      id: `compare_quantity:spots-${i}`,
      type: "compare_quantity",
      variant: "spots",
      skills: ["number_sense.subitize"],
      a: 5,
      b: 7,
      targetForm: "scatter",
      scatterSeed: 1,
      options: [card(4, "scatter", 2), sameLook ? card(5, "scatter", 9) : card(5, "frame"), card(6, "fingers"), card(7, "row")],
    });
    const set = (sameLook: number) => Array.from({ length: 10 }, (_, i) => item(i, i < sameLook));

    it("passes the right card in the target's form on 2 and on 3 items of 10", () => {
      expect(spotsRule(set(2))).toEqual([]);
      expect(spotsRule(set(3))).toEqual([]);
    });

    it("catches it on too few items (avoid the target's form) and on too many (pick the target's form)", () => {
      expect(spotsRule(set(1)).join()).toMatch(/on 10% of the items/);
      expect(spotsRule(set(4)).join()).toMatch(/on 40% of the items/);
    });
  });

  describe("Count On From the Bigger", () => {
    const sum = (i: number, start: number, step: number): ActivityOf<"number_line_jump"> => ({
      ...b,
      id: `number_line_jump:count_on-${i}`,
      type: "number_line_jump",
      variant: "count_on",
      skills: ["fluency.count_on", "fluency.add_within_20"],
      start,
      target: start + step,
      step,
    });
    // Six sums within ten, then six past ten: the hardest third is the last five, all past ten.
    const withTeens = (teens: [number, number][]) => [
      sum(0, 6, 2), sum(1, 2, 5), sum(2, 7, 1), sum(3, 1, 6), sum(4, 5, 3), sum(5, 3, 4),
      ...teens.map(([start, step], i) => sum(10 + i, start, step)),
    ];

    it("passes a hardest third holding both orders, each a third of it or more", () => {
      const both = withTeens([[9, 2], [2, 9], [12, 3], [3, 12], [14, 2], [1, 15]]);
      expect(hardestThird(both, both)).toHaveLength(5);
      expect(countOnRule(both, both)).toEqual([]);
    });

    it("catches a hardest third that is all one order, or holds the other order only once", () => {
      const biggerOnly = withTeens([[9, 2], [12, 3], [14, 2], [11, 3], [15, 2], [13, 1]]);
      expect(countOnRule(biggerOnly, biggerOnly).join()).toMatch(/smaller number first in 0 of 5/);
      const once = withTeens([[2, 9], [3, 12], [1, 15], [9, 2], [2, 13], [3, 11]]);
      expect(countOnRule(once, once).join()).toMatch(/bigger number first in 1 of 5/);
    });
  });

  describe("Nest Story", () => {
    const story = (i: number, prefill: number, target: number): ActivityOf<"ten_frame_build"> => ({
      ...b,
      id: `ten_frame_build:story-${i}`,
      type: "ten_frame_build",
      variant: "story",
      skills: ["operations.story_problems_10"],
      prefill,
      target,
      frames: 1,
    });
    const set = (adds: number, takes: number) => [
      ...Array.from({ length: adds }, (_, i) => story(i, 3, 5)),
      ...Array.from({ length: takes }, (_, i) => story(100 + i, 6, 2)),
    ];

    it("passes add-to and take-from stories 5 and 5, and 4 and 6", () => {
      expect(storyRule(set(5, 5))).toEqual([]);
      expect(storyRule(set(4, 6))).toEqual([]);
    });

    it("catches a set an always-adds or always-takes child could pass", () => {
      expect(storyRule(set(3, 7)).join()).toMatch(/add-to stories are 30%/);
      expect(storyRule(set(8, 2)).join()).toMatch(/take-from stories are 20%/);
    });
  });

  describe("Pond Reflection", () => {
    const double = (a: number, c: number): ActivityOf<"ten_frame_build"> => ({
      ...b,
      id: `ten_frame_build:double-${a}-${c}`,
      type: "ten_frame_build",
      variant: "double",
      skills: ["fluency.doubles_near"],
      addends: [a, c],
      target: a + c,
      frames: a + c > 10 ? 2 : 1,
    });

    it("passes every board item written smaller first: tiersFor puts the bigger-first ones on the pad", () => {
      const items = [double(3, 3), double(3, 4), double(4, 3), double(6, 7), double(7, 6)];
      expect(doubleRule(items)).toEqual([]);
    });

    it("catches a near double written bigger first on the board when the pad-only rule is missing", () => {
      const kindTiersOnly = (): readonly CpaLevel[] => ["concrete", "pictorial", "abstract"];
      expect(doubleRule([double(3, 4), double(4, 3)], kindTiersOnly)).toEqual(["ten_frame_build:double-4-3 is on the board written bigger first"]);
    });
  });
});
