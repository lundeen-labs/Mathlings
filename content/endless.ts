/**
 * Endless procedural level generator across ALL 5 live Jungle regions and ALL 23 math kinds
 * (`type:variant`). Fires after a region's static curriculum is mastered so a child never hits a
 * static 4-item dead-end loop.
 *
 * Physical renderer & schema invariants enforced at construction:
 *  - Every item satisfies `activitySchema`, `assertNoTimer`, `regionOf(a) === regionId`, and
 *    `regionByType(a) === regionId` (guide voice and first-try cheer always match the board).
 *  - `base_ten_compose` with `loose: true` (Bamboo Bundler): value in `11..49` (`LOOSE_MAX_TENS = 5`).
 *  - `balance_equation` (all variants): both sides stay in `1..10` so pan stone piles stay <= 2 rows.
 *  - `fact_recall:within_5`: operands & answers stay within `0..5` per hand (`HandsPicture`).
 *  - `fact_recall:missing`: operands & results stay within `0..20` so "Show me with stones" fits 320px phones.
 *  - `fact_recall:default`: 2-digit pad cap respected (`0 <= answer <= 99`).
 */

import { ENDLESS_DEFAULTS } from "../core/constants";
import { kindKey, type Activity, type CpaLevel, type SkillId } from "../core/types";
import { regionByType, regionOf, type JungleRegionId } from "../game/guides";
import { producibleTags } from "../player/diagnose";
import { eloTierNudge, type EloModel } from "../mastery/calibration";
import { clampTier, cpaForTier, formatEndlessId, MAX_ENDLESS_TIER, type LadderState } from "../mastery/ladder";

export interface EndlessSlot {
  /** Unique slot key `<regionId>/<kindSlug>`, stored inside procedural ids. */
  slotKey: string;
  regionId: JungleRegionId;
  /** Canonical kind key (`type:variant`). */
  kind: string;
  build: (tier: number, rand: () => number) => Activity;
}

const pickInt = (min: number, max: number, rand: () => number): number => {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  if (hi <= lo) return lo;
  return lo + Math.floor(rand() * (hi - lo + 1));
};

const pickOne = <T>(items: readonly T[], rand: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(rand() * items.length))];

function finishItem(item: Activity, slotKey: string, tier: number, sig: string): Activity {
  return {
    ...item,
    id: formatEndlessId(slotKey, tier, sig),
    misconceptionTags: producibleTags(item),
  };
}

/** Avoid counting/cardinal CPA abstract jumping out of valid compare single-tier rules. */
function spatialCpa(tier: number): CpaLevel {
  return cpaForTier(tier);
}

// ===========================================================================
// 1. Banana Grove (`number_meadow`, guide: beaker) — all 9 kinds (10 slots)
// ===========================================================================

const groveBasket: EndlessSlot = {
  slotKey: "number_meadow/ten_basket",
  regionId: "number_meadow",
  kind: "ten_frame_build:default",
  build(tier, rand) {
    const minT = tier <= 2 ? 2 : 5;
    const target = pickInt(minT, 10, rand);
    const skills: SkillId[] = target <= 5 ? ["number_sense.count"] : ["number_sense.cardinality"];
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        target,
        frames: 1,
        skills,
        cpa: spatialCpa(tier),
        promptAudio: `build.${target}`,
      },
      groveBasket.slotKey,
      tier,
      `basket-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveChain: EndlessSlot = {
  slotKey: "number_meadow/monkey_chain",
  regionId: "number_meadow",
  kind: "ten_frame_build:default",
  build(tier, rand) {
    const minT = tier <= 2 ? 3 : 6;
    const target = pickInt(minT, 10, rand);
    const skills: SkillId[] = target <= 5 ? ["number_sense.count"] : ["number_sense.cardinality"];
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        target,
        frames: 1,
        layout: "chain",
        skills,
        cpa: spatialCpa(tier),
        promptAudio: `chain.${target}`,
      },
      groveChain.slotKey,
      tier,
      `chain-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveScatter: EndlessSlot = {
  slotKey: "number_meadow/scatter",
  regionId: "number_meadow",
  kind: "ten_frame_build:scatter",
  build(tier, rand) {
    const minT = tier <= 2 ? 2 : 5;
    const target = pickInt(minT, 10, rand);
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        variant: "scatter",
        layout: "scatter",
        target,
        frames: 1,
        skills: ["number_sense.cardinality"],
        cpa: spatialCpa(tier),
        promptAudio: `scatter.${target}`,
      },
      groveScatter.slotKey,
      tier,
      `scatter-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveFillTo: EndlessSlot = {
  slotKey: "number_meadow/fill_to",
  regionId: "number_meadow",
  kind: "ten_frame_build:fill_to",
  build(tier, rand) {
    const twoFrames = tier >= 4;
    const delta = rand() < 0.5 ? 1 : -1;
    const start = twoFrames
      ? pickInt(delta > 0 ? 10 : 11, delta > 0 ? 19 : 20, rand)
      : pickInt(delta > 0 ? 1 : 2, delta > 0 ? 9 : 10, rand);
    const target = start + delta;
    const frames: 1 | 2 = twoFrames ? 2 : 1;
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        variant: "fill_to",
        start,
        target,
        frames,
        skills: ["number_sense.one_more_less"],
        cpa: spatialCpa(tier),
        promptAudio: `fill_to.${start}.${target}`,
      },
      groveFillTo.slotKey,
      tier,
      `fill-${start}-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveLineDefault: EndlessSlot = {
  slotKey: "number_meadow/line_hop",
  regionId: "number_meadow",
  kind: "number_line_jump:default",
  build(tier, rand) {
    const back = tier >= 2 && rand() < 0.45;
    if (back) {
      const start = pickInt(5, 10, rand);
      const jump = pickInt(1, Math.min(5, start - 1), rand);
      const target = start - jump;
      return finishItem(
        {
          id: "",
          type: "number_line_jump",
          start,
          target,
          step: -jump,
          skills: ["number_sense.count"],
          cpa: spatialCpa(tier),
          promptAudio: `jump.${start}.${target}`,
        },
        groveLineDefault.slotKey,
        tier,
        `bed-${start}-${target}-${spatialCpa(tier)}`,
      );
    }
    const start = tier <= 2 ? 0 : pickInt(0, 5, rand);
    const target = pickInt(Math.max(2, start + 2), 10, rand);
    return finishItem(
      {
        id: "",
        type: "number_line_jump",
        start,
        target,
        step: target - start,
        skills: ["number_sense.count"],
        cpa: spatialCpa(tier),
        promptAudio: `jump.${start}.${target}`,
      },
      groveLineDefault.slotKey,
      tier,
      `vine-${start}-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveCountOnFrom: EndlessSlot = {
  slotKey: "number_meadow/count_on_from",
  regionId: "number_meadow",
  kind: "number_line_jump:count_on_from",
  build(tier, rand) {
    const start = tier <= 3 ? pickInt(2, 10, rand) : pickInt(7, 16, rand);
    const maxJump = Math.min(tier <= 2 ? 3 : 5, 20 - start);
    const jump = pickInt(2, Math.max(2, maxJump), rand);
    const target = Math.min(20, start + jump);
    return finishItem(
      {
        id: "",
        type: "number_line_jump",
        variant: "count_on_from",
        start,
        target,
        step: target - start,
        max: 20,
        skills: ["number_sense.count_sequence"],
        cpa: spatialCpa(tier),
        promptAudio: `count_on_from.${start}.${target}`,
      },
      groveCountOnFrom.slotKey,
      tier,
      `cof-${start}-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveDecades: EndlessSlot = {
  slotKey: "number_meadow/decades",
  regionId: "number_meadow",
  kind: "number_line_jump:decades",
  build(tier, rand) {
    const startTen = tier <= 3 ? pickInt(0, 4, rand) : pickInt(1, 7, rand);
    const maxStepTens = Math.min(tier <= 3 ? 4 : 5, 10 - startTen);
    const stepTens = pickInt(1, Math.max(1, maxStepTens), rand);
    const start = startTen * 10;
    const target = (startTen + stepTens) * 10;
    return finishItem(
      {
        id: "",
        type: "number_line_jump",
        variant: "decades",
        start,
        target,
        step: target - start,
        tick: 10,
        max: 100,
        skills: ["number_sense.count_sequence"],
        cpa: spatialCpa(tier),
        promptAudio: `decades.${start}.${target}`,
      },
      groveDecades.slotKey,
      tier,
      `dec-${start}-${target}-${spatialCpa(tier)}`,
    );
  },
};

const groveCountBack: EndlessSlot = {
  slotKey: "number_meadow/count_back",
  regionId: "number_meadow",
  kind: "number_line_jump:count_back",
  build(tier, rand) {
    const start = tier <= 3 ? pickInt(6, 12, rand) : pickInt(11, 20, rand);
    const drop = pickInt(1, Math.min(tier <= 3 ? 4 : 6, start - 1), rand);
    const target = start - drop;
    return finishItem(
      {
        id: "",
        type: "number_line_jump",
        variant: "count_back",
        start,
        target,
        step: -drop,
        max: 20,
        skills: ["number_sense.count_sequence", "number_sense.one_more_less"],
        cpa: spatialCpa(tier),
        promptAudio: `count_back.${start}.${target}`,
      },
      groveCountBack.slotKey,
      tier,
      `back-${start}-${target}-${spatialCpa(tier)}`,
    );
  },
};

function comparePairForTier(tier: number, maxCap: number, rand: () => number): [number, number] {
  const maxVal = Math.min(maxCap, tier <= 2 ? 7 : tier <= 5 ? 10 : maxCap);
  const a = pickInt(1, maxVal, rand);
  const deltas = tier <= 2 ? [-3, -2, 0, 2, 3] : [-2, -1, 0, 1, 2];
  for (let i = 0; i < 6; i++) {
    const d = pickOne(deltas, rand);
    const b = a + d;
    if (b >= 1 && b <= maxVal) return [a, b];
  }
  return [a, a === maxVal ? a - 1 : a + 1];
}

const groveCompareBunch: EndlessSlot = {
  slotKey: "number_meadow/compare_bunch",
  regionId: "number_meadow",
  kind: "compare_quantity:default",
  build(tier, rand) {
    // Keep bunch counts <= 12 so both leaf mats stay crisp on 320px viewports.
    const [a, b] = comparePairForTier(tier, 12, rand);
    return finishItem(
      {
        id: "",
        type: "compare_quantity",
        a,
        b,
        skills: ["number_sense.compare"],
        cpa: "concrete",
        promptAudio: `compare.${a}.${b}`,
      },
      groveCompareBunch.slotKey,
      tier,
      `cmp-${a}v${b}`,
    );
  },
};

const groveCompareNumerals: EndlessSlot = {
  slotKey: "number_meadow/numerals",
  regionId: "number_meadow",
  kind: "compare_quantity:numerals",
  build(tier, rand) {
    const [a, b] = comparePairForTier(tier, 15, rand);
    return finishItem(
      {
        id: "",
        type: "compare_quantity",
        variant: "numerals",
        a,
        b,
        skills: ["number_sense.compare_numerals", "number_sense.compare"],
        cpa: "abstract",
        promptAudio: `numerals.${a}.${b}`,
      },
      groveCompareNumerals.slotKey,
      tier,
      `num-${a}v${b}`,
    );
  },
};

const groveCompareMixed: EndlessSlot = {
  slotKey: "number_meadow/numeral_vs_group",
  regionId: "number_meadow",
  kind: "compare_quantity:numeral_vs_group",
  build(tier, rand) {
    const [a, b] = comparePairForTier(tier, 12, rand);
    return finishItem(
      {
        id: "",
        type: "compare_quantity",
        variant: "numeral_vs_group",
        a,
        b,
        skills: ["number_sense.compare_numerals", "number_sense.compare"],
        cpa: "pictorial",
        promptAudio: `numeral_vs_group.${a}.${b}`,
      },
      groveCompareMixed.slotKey,
      tier,
      `nvg-${a}v${b}`,
    );
  },
};

// ===========================================================================
// 2. Hammock Hollow (`hammock_hollow`, guide: zen) — all 5 kinds
// ===========================================================================

const hollowJoin: EndlessSlot = {
  slotKey: "hammock_hollow/join",
  regionId: "hammock_hollow",
  kind: "ten_frame_build:join",
  build(tier, rand) {
    const start = pickInt(1, 7, rand);
    const maxMore = Math.min(tier <= 2 ? 3 : 5, 10 - start);
    const more = pickInt(1, Math.max(1, maxMore), rand);
    const target = start + more;
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        variant: "join",
        start,
        startLocked: true,
        target,
        frames: 1,
        skills: ["operations.join_separate_10", "operations.story_problems_10"],
        cpa: spatialCpa(tier),
        promptAudio: `join.${start}.${more}`,
      },
      hollowJoin.slotKey,
      tier,
      `join-${start}+${more}-${spatialCpa(tier)}`,
    );
  },
};

const hollowSeparate: EndlessSlot = {
  slotKey: "hammock_hollow/separate",
  regionId: "hammock_hollow",
  kind: "ten_frame_build:separate",
  build(tier, rand) {
    const start = pickInt(tier <= 2 ? 3 : 5, 10, rand);
    const off = pickInt(1, Math.min(tier <= 2 ? 3 : 5, start - 1), rand);
    const target = start - off;
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        variant: "separate",
        start,
        target,
        frames: 1,
        skills: ["operations.join_separate_10", "operations.story_problems_10"],
        cpa: spatialCpa(tier),
        promptAudio: `separate.${start}.${off}`,
      },
      hollowSeparate.slotKey,
      tier,
      `sep-${start}-${off}-${spatialCpa(tier)}`,
    );
  },
};

const hollowSpill: EndlessSlot = {
  slotKey: "hammock_hollow/spill",
  regionId: "hammock_hollow",
  kind: "make_ten:spill",
  build(tier, rand) {
    // Whole MUST stay < 10 here so regionByType matches hammock_hollow (whole === 10 belongs to fact_forest).
    const whole = pickInt(tier <= 2 ? 4 : 6, 9, rand);
    const addend = pickInt(1, whole - 1, rand);
    return finishItem(
      {
        id: "",
        type: "make_ten",
        variant: "spill",
        addend,
        whole,
        skills: ["operations.number_bonds_10"],
        cpa: spatialCpa(tier),
        promptAudio: `spill.${whole}.${addend}`,
      },
      hollowSpill.slotKey,
      tier,
      `spill-${whole}-${addend}-${spatialCpa(tier)}`,
    );
  },
};

const hollowHiddenSmall: EndlessSlot = {
  slotKey: "hammock_hollow/hidden",
  regionId: "hammock_hollow",
  kind: "make_ten:hidden",
  build(tier, rand) {
    const whole = pickInt(5, 9, rand);
    const addend = pickInt(1, whole - 1, rand);
    return finishItem(
      {
        id: "",
        type: "make_ten",
        variant: "hidden",
        addend,
        whole,
        cover: true,
        skills: ["operations.number_bonds_10"],
        cpa: spatialCpa(tier),
        promptAudio: `hidden.${whole}.${addend}`,
      },
      hollowHiddenSmall.slotKey,
      tier,
      `hid-${whole}-${addend}-${spatialCpa(tier)}`,
    );
  },
};

const hollowWithinFive: EndlessSlot = {
  slotKey: "hammock_hollow/within_5",
  regionId: "hammock_hollow",
  kind: "fact_recall:within_5",
  build(tier, rand) {
    // Concrete/pictorial render up to 5 fingers per hand; zero-facts render cleanly in abstract.
    const adding = rand() < 0.55;
    const minVal = tier <= 3 ? 1 : 0;
    let a: number;
    let b: number;
    if (adding) {
      a = pickInt(minVal, 4, rand);
      b = pickInt(minVal, 5 - a, rand);
    } else {
      a = pickInt(2, 5, rand);
      b = pickInt(minVal, a, rand);
    }
    const zeroFact = a === 0 || b === 0;
    const cpa: CpaLevel = tier >= 4 || zeroFact ? "abstract" : tier <= 1 ? "concrete" : "pictorial";
    return finishItem(
      {
        id: "",
        type: "fact_recall",
        variant: "within_5",
        fact: [a, adding ? "+" : "-", b],
        skills: ["fluency.within_5"],
        cpa,
        promptAudio: `within_5.${a}.${adding ? "add" : "sub"}.${b}`,
      },
      hollowWithinFive.slotKey,
      tier,
      `w5-${a}${adding ? "+" : "-"}${b}-${cpa}`,
    );
  },
};

// ===========================================================================
// 3. Lily Pond (`fact_forest`, guide: rhythm) — all 4 slots
// ===========================================================================

const pondMakeTen: EndlessSlot = {
  slotKey: "fact_forest/make_ten",
  regionId: "fact_forest",
  kind: "make_ten:default",
  build(tier, rand) {
    const addend = pickInt(1, 9, rand);
    return finishItem(
      {
        id: "",
        type: "make_ten",
        addend,
        skills: ["fluency.make_ten"],
        cpa: spatialCpa(tier),
        promptAudio: `make_ten.${addend}`,
      },
      pondMakeTen.slotKey,
      tier,
      `mt-${addend}-${spatialCpa(tier)}`,
    );
  },
};

const pondHiddenTen: EndlessSlot = {
  slotKey: "fact_forest/hidden_ten",
  regionId: "fact_forest",
  kind: "make_ten:hidden",
  build(tier, rand) {
    const addend = pickInt(1, 9, rand);
    return finishItem(
      {
        id: "",
        type: "make_ten",
        variant: "hidden",
        addend,
        whole: 10,
        cover: true,
        skills: ["fluency.make_ten", "operations.number_bonds_10"],
        cpa: spatialCpa(tier),
        promptAudio: `hidden.10.${addend}`,
      },
      pondHiddenTen.slotKey,
      tier,
      `hid10-${addend}-${spatialCpa(tier)}`,
    );
  },
};

const pondLeapFrog: EndlessSlot = {
  slotKey: "fact_forest/leap_frog",
  regionId: "fact_forest",
  kind: "number_line_jump:default",
  build(tier, rand) {
    const start = pickInt(4, 9, rand);
    const target = pickInt(11, Math.min(20, start + 9), rand);
    return finishItem(
      {
        id: "",
        type: "number_line_jump",
        start,
        target,
        step: target - start,
        max: 20,
        skills: ["fluency.add_within_20"],
        cpa: spatialCpa(tier),
        promptAudio: `leap.${start}.${target}`,
      },
      pondLeapFrog.slotKey,
      tier,
      `leap-${start}-${target}-${spatialCpa(tier)}`,
    );
  },
};

const pondQuickFacts: EndlessSlot = {
  slotKey: "fact_forest/fact_recall",
  regionId: "fact_forest",
  kind: "fact_recall:default",
  build(tier, rand) {
    const adding = rand() < 0.55;
    let a: number;
    let b: number;
    let cpa: CpaLevel;
    if (tier <= 2) {
      // Facts within 10: pictorial dots on tier 1-2 for non-zero addition, abstract otherwise.
      if (adding) {
        a = pickInt(2, 8, rand);
        b = pickInt(1, Math.max(1, 10 - a), rand);
      } else {
        a = pickInt(4, 10, rand);
        b = pickInt(1, a - 1, rand);
      }
      cpa = adding ? "pictorial" : "abstract";
    } else if (tier <= 5) {
      // Fluency bridging 10 up to 20.
      if (adding) {
        a = pickInt(6, 12, rand);
        b = pickInt(Math.max(2, 11 - a), Math.min(9, 20 - a), rand);
      } else {
        a = pickInt(11, 20, rand);
        b = pickInt(2, 9, rand);
      }
      cpa = "abstract";
    } else {
      // Never-ending 2-digit mental facts, strictly <= 99 for the 2-digit pad.
      if (adding) {
        const capA = tier === 6 ? 45 : 75;
        a = pickInt(14, capA, rand);
        b = pickInt(11, Math.min(tier === 6 ? 35 : 49, 99 - a), rand);
      } else {
        const minA = tier === 6 ? 25 : 40;
        a = pickInt(minA, 99, rand);
        b = pickInt(11, Math.min(tier === 6 ? 29 : 59, a - 5), rand);
      }
      cpa = "abstract";
    }
    const op = adding ? "+" : "-";
    return finishItem(
      {
        id: "",
        type: "fact_recall",
        fact: [a, op, b],
        skills: ["fluency.add_within_20"],
        cpa,
        promptAudio: `fact.${a}.${adding ? "add" : "sub"}.${b}`,
      },
      pondQuickFacts.slotKey,
      tier,
      `fact-${a}${op}${b}`,
    );
  },
};

// ===========================================================================
// 4. Tower Cliffs (`place_valley`, guide: atlas) — all 3 slots
// ===========================================================================

const cliffsTeenFrame: EndlessSlot = {
  slotKey: "place_valley/teen_frame",
  regionId: "place_valley",
  kind: "ten_frame_build:default",
  build(tier, rand) {
    const target = pickInt(11, 19, rand);
    return finishItem(
      {
        id: "",
        type: "ten_frame_build",
        target,
        frames: 2,
        skills: ["place_value.teen"],
        cpa: spatialCpa(tier),
        promptAudio: `build.${target}`,
      },
      cliffsTeenFrame.slotKey,
      tier,
      `teen-${target}-${spatialCpa(tier)}`,
    );
  },
};

const cliffsBaseTen: EndlessSlot = {
  slotKey: "place_valley/base_ten",
  regionId: "place_valley",
  kind: "base_ten_compose:default",
  build(tier, rand) {
    const minV = tier <= 2 ? 11 : tier <= 5 ? 25 : 45;
    const maxV = tier <= 2 ? 39 : tier <= 5 ? 79 : 99;
    const value = pickInt(minV, maxV, rand);
    const skills: SkillId[] = value < 20 ? ["place_value.teen"] : ["place_value.two_digit"];
    return finishItem(
      {
        id: "",
        type: "base_ten_compose",
        value,
        skills,
        cpa: spatialCpa(tier),
        promptAudio: `compose.${value}`,
      },
      cliffsBaseTen.slotKey,
      tier,
      `bt-${value}-${spatialCpa(tier)}`,
    );
  },
};

const cliffsBundler: EndlessSlot = {
  slotKey: "place_valley/bundle",
  regionId: "place_valley",
  kind: "base_ten_compose:bundle",
  build(tier, rand) {
    // HARD PHYSICAL CEILING: Bamboo Bundler's rack max is 49 (LOOSE_MAX_TENS = 5 throws >= 50).
    const minV = tier <= 2 ? 11 : tier <= 4 ? 21 : 31;
    const maxV = tier <= 2 ? 24 : tier <= 4 ? 38 : 49;
    const value = pickInt(minV, maxV, rand);
    const skills: SkillId[] = value < 20 ? ["place_value.teen"] : ["place_value.two_digit"];
    return finishItem(
      {
        id: "",
        type: "base_ten_compose",
        variant: "bundle",
        value,
        loose: true,
        skills,
        cpa: spatialCpa(tier),
        promptAudio: `bundle.${value}`,
      },
      cliffsBundler.slotKey,
      tier,
      `bnd-${value}-${spatialCpa(tier)}`,
    );
  },
};

// ===========================================================================
// 5. Seesaw River (`balance_bay`, guide: pixel) — all 4 slots
// ===========================================================================

const riverBalance: EndlessSlot = {
  slotKey: "balance_bay/balance",
  regionId: "balance_bay",
  kind: "balance_equation:default",
  build(tier, rand) {
    // Pan max ceiling <= 10 stones so pans stay below the beam pivot.
    const maxTotal = tier <= 2 ? 6 : 10;
    const a = pickInt(1, Math.min(6, maxTotal - 1), rand);
    const b = pickInt(1, Math.min(6, maxTotal - a), rand);
    const missing: "left" | "right" = rand() < 0.5 ? "right" : "left";
    const sum = { left: a, op: "+" as const, right: b };
    return finishItem(
      {
        id: "",
        type: "balance_equation",
        left: missing === "right" ? sum : a + b,
        right: missing === "right" ? a + b : sum,
        missing,
        skills: ["equality.relation"],
        cpa: spatialCpa(tier),
        promptAudio: `balance.${a}.${b}.${missing === "right" ? "r" : "l"}`,
      },
      riverBalance.slotKey,
      tier,
      `bal-${a}+${b}-${missing}-${spatialCpa(tier)}`,
    );
  },
};

const riverTurnaround: EndlessSlot = {
  slotKey: "balance_bay/turnaround",
  regionId: "balance_bay",
  kind: "balance_equation:turnaround",
  build(tier, rand) {
    const maxTotal = tier <= 2 ? 7 : 10;
    const a = pickInt(1, Math.min(7, maxTotal - 2), rand);
    let b = pickInt(1, Math.min(7, maxTotal - a), rand);
    if (a === b) b = a > 1 ? a - 1 : a + 1;
    return finishItem(
      {
        id: "",
        type: "balance_equation",
        variant: "turnaround",
        left: { left: a, op: "+", right: b },
        right: { left: b, op: "+", right: a },
        missing: "right",
        term: "right",
        skills: ["equality.relation"],
        cpa: spatialCpa(tier),
        promptAudio: `turnaround.${a}.${b}`,
      },
      riverTurnaround.slotKey,
      tier,
      `trn-${a}+${b}-${spatialCpa(tier)}`,
    );
  },
};

const riverAnySlot: EndlessSlot = {
  slotKey: "balance_bay/any_slot",
  regionId: "balance_bay",
  kind: "balance_equation:any_slot",
  build(tier, rand) {
    const maxTotal = tier <= 2 ? 7 : 10;
    const a = pickInt(1, Math.min(6, maxTotal - 1), rand);
    const b = pickInt(1, Math.min(6, maxTotal - a), rand);
    const c = a + b;
    const sum = { left: a, op: "+" as const, right: b };
    const mode = pickOne(["l", "r", "flip"] as const, rand);
    return finishItem(
      {
        id: "",
        type: "balance_equation",
        variant: "any_slot",
        left: mode === "flip" ? c : sum,
        right: mode === "flip" ? sum : c,
        missing: mode === "flip" ? "right" : "left",
        term: mode === "r" ? "right" : "left",
        skills: ["equality.unknown_position"],
        cpa: spatialCpa(tier),
        promptAudio: `any_slot.${mode}.${a}.${b}`,
      },
      riverAnySlot.slotKey,
      tier,
      `any-${mode}-${a}+${b}-${spatialCpa(tier)}`,
    );
  },
};

const riverMissing: EndlessSlot = {
  slotKey: "balance_bay/missing",
  regionId: "balance_bay",
  kind: "fact_recall:missing",
  build(tier, rand) {
    const adding = rand() < 0.6;
    const blank: 0 | 1 = rand() < 0.5 ? 0 : 1;
    const maxWhole = tier <= 3 ? 10 : 20;
    let a: number;
    let b: number;
    if (adding) {
      const whole = pickInt(tier <= 3 ? 4 : 9, maxWhole, rand);
      a = pickInt(1, whole - 1, rand);
      b = whole - a;
    } else {
      a = pickInt(tier <= 3 ? 4 : 9, maxWhole, rand);
      b = pickInt(1, a - 1, rand);
    }
    const op = adding ? "+" : "-";
    const cpa: CpaLevel = tier <= 2 ? "pictorial" : "abstract";
    return finishItem(
      {
        id: "",
        type: "fact_recall",
        variant: "missing",
        fact: [a, op, b],
        blank,
        skills: ["equality.unknown_position"],
        cpa,
        promptAudio: `missing.${blank}.${a}.${adding ? "add" : "sub"}.${b}`,
      },
      riverMissing.slotKey,
      tier,
      `mis-${blank}-${a}${op}${b}-${cpa}`,
    );
  },
};

export const ENDLESS_SLOTS: readonly EndlessSlot[] = [
  groveBasket,
  groveChain,
  groveScatter,
  groveFillTo,
  groveLineDefault,
  groveCountOnFrom,
  groveDecades,
  groveCountBack,
  groveCompareBunch,
  groveCompareNumerals,
  groveCompareMixed,
  hollowJoin,
  hollowSeparate,
  hollowSpill,
  hollowHiddenSmall,
  hollowWithinFive,
  pondMakeTen,
  pondHiddenTen,
  pondLeapFrog,
  pondQuickFacts,
  cliffsTeenFrame,
  cliffsBaseTen,
  cliffsBundler,
  riverBalance,
  riverTurnaround,
  riverAnySlot,
  riverMissing,
];

export const SLOTS_BY_REGION: Readonly<Record<JungleRegionId, readonly EndlessSlot[]>> = {
  number_meadow: ENDLESS_SLOTS.filter((s) => s.regionId === "number_meadow"),
  hammock_hollow: ENDLESS_SLOTS.filter((s) => s.regionId === "hammock_hollow"),
  fact_forest: ENDLESS_SLOTS.filter((s) => s.regionId === "fact_forest"),
  place_valley: ENDLESS_SLOTS.filter((s) => s.regionId === "place_valley"),
  balance_bay: ENDLESS_SLOTS.filter((s) => s.regionId === "balance_bay"),
};

/**
 * Verify that generated items match their regional host and kind invariants. Used mainly in tests.
 */
export function slotForItem(item: Activity): EndlessSlot | undefined {
  const r = regionOf(item);
  const k = kindKey(item);
  if (regionByType(item) !== r) return undefined;
  return SLOTS_BY_REGION[r].find((s) => s.kind === k);
}

/**
 * Pick the next procedural endless activity for a region using the adaptive Kaernbach staircase,
 * Elo tier nudge, round-robin slot rotation across all regional kinds, and anti-repeat filter.
 */
export function generateEndlessActivity(
  ladder: LadderState,
  elo?: EloModel,
  rand: () => number = Math.random,
): Activity | null {
  const slots = SLOTS_BY_REGION[ladder.regionId as JungleRegionId];
  if (!slots || slots.length === 0) return null;

  // Rotate evenly away from the last N played slots so every activity type gets fair turns.
  const avoidCount = Math.min(slots.length - 1, 3);
  const recentSet = new Set(ladder.recentSlots.slice(-avoidCount));
  const pool = slots.filter((s) => !recentSet.has(s.slotKey));
  const slot = pickOne(pool.length > 0 ? pool : slots, rand);

  const nudge = elo ? eloTierNudge(elo, slot.slotKey, ladder.effectiveTier) : 0;
  const tier = clampTier(Math.min(MAX_ENDLESS_TIER, ladder.effectiveTier + nudge));
  const recentSigs = new Set(ladder.recentSigs.slice(-ENDLESS_DEFAULTS.recentWindow));

  let candidate = slot.build(tier, rand);
  for (let attempt = 0; attempt < 12; attempt++) {
    const sig = candidate.id.split(":").slice(3).join(":");
    if (!recentSigs.has(sig)) return candidate;
    candidate = slot.build(tier, rand);
  }
  return candidate;
}
