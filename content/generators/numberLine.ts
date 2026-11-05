import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_NUMBER_LINE } from "../../player/diagnosers/numberLine";

/**
 * The number-line family's kinds (see `TEN_FRAME_KIND_META` for the rules). The default kind, Beaker's
 * vine and the Five Little Monkeys bed within 10, has no row of its own in the catalogue.
 */
export const NUMBER_LINE_KIND_META: Record<KindKeyOf<"number_line_jump">, KindMeta> = {
  "number_line_jump:default": { name: "Vine Swing and Monkey Bed" },
  "number_line_jump:leap": { name: "Leap Frog", row: 29 },
  "number_line_jump:count_on_from": { name: "Start Here", row: 7 },
  "number_line_jump:decades": { name: "Vine Climb by Tens", row: 8 },
  "number_line_jump:count_back": {
    name: "Coconut Countdown",
    row: 9,
    supportOnly: { "number_sense.count_sequence": "counting back is not counting forward from a number or by tens (K.CC.1, K.CC.2)" },
  },
  // Wave 1b (contract wave-1b.md E2): declared by the foundation, built by the family package.
  "number_line_jump:count_on": { name: "Count On From the Bigger", row: 38, pending: true },
};

const HOP_TAGS = PRODUCIBLE_NUMBER_LINE["number_line_jump:default"];

export function numberLineJumpItems(): Activity[] {
  const items: Activity[] = [];
  // 1. Addition from 0
  for (let target = 1; target <= 10; target++) {
    items.push({
      id: `number_line_jump:0-${target}`,
      type: "number_line_jump",
      start: 0,
      target,
      step: target,
      skills: ["number_sense.count"],
      // CPA starts concrete: the first, shortest hops are with the frog on its log.
      cpa: target <= 5 ? "concrete" : "pictorial",
      promptAudio: `jump.0.${target}`,
      misconceptionTags: [...HOP_TAGS],
    });
  }
  // 2. Addition from non-zero starts (counting on)
  for (let start = 1; start <= 5; start++) {
    for (let jump = 1; jump <= 5; jump++) {
      items.push({
        id: `number_line_jump:${start}-${start + jump}`,
        type: "number_line_jump",
        start,
        target: start + jump,
        step: jump,
        skills: ["number_sense.count"],
        cpa: "pictorial",
        promptAudio: `jump.${start}.${start + jump}`,
        misconceptionTags: [...HOP_TAGS],
      });
    }
  }
  // 3. Subtraction jumps (backwards)
  for (let start = 5; start <= 10; start++) {
    for (let jump = 1; jump <= 4; jump++) {
      if (start - jump < 0) continue;
      items.push({
        id: `number_line_jump:${start}-${start - jump}`,
        type: "number_line_jump",
        start,
        target: start - jump,
        step: -jump,
        skills: ["number_sense.count"],
        cpa: "pictorial",
        promptAudio: `jump.${start}.${start - jump}`,
        misconceptionTags: [...HOP_TAGS],
      });
    }
  }
  return items;
}

/**
 * Leap Frog at Lily Pond: Rhythm starts on a lily pad and leaps on past 10, counting on across the
 * ten (start 5 to 9, totals 11 to 17), the bridge-through-ten strategy for adding within 20.
 */
export function leapFrogItems(): Activity[] {
  const items: Activity[] = [];
  for (let start = 5; start <= 9; start++) {
    for (let step = 3; step <= 8; step++) {
      const target = start + step;
      if (target <= 10 || target > 17) continue;
      items.push({
        id: `number_line_jump:leap-${start}-${target}`,
        type: "number_line_jump",
        variant: "leap",
        start,
        target,
        step,
        skills: ["fluency.add_within_20"],
        cpa: target <= 13 ? "concrete" : "pictorial",
        promptAudio: `leap.${start}.${target}`,
        misconceptionTags: [...PRODUCIBLE_NUMBER_LINE["number_line_jump:leap"]],
      });
    }
  }
  return items;
}

/**
 * Start Here at Banana Grove (#7, K.CC.2): Beaker starts on vine n, never on 1, and counts on 1 to 3
 * hops. Starts run 6 to 17, so the counting on is never from a number a child counts to anyway; the
 * default vine items already count on from 1 to 5 (contract §2.2). Easiest first: lines within ten,
 * then the teens; one hop before two before three, then the smaller start.
 */
function countOnFromItems(): Activity[] {
  const rows: { start: number; jump: number }[] = [];
  for (let start = 6; start <= 17; start++) {
    for (let jump = 1; jump <= 3; jump++) if (start + jump <= 20) rows.push({ start, jump });
  }
  const band = (r: { start: number; jump: number }) => (r.start + r.jump <= 10 ? 0 : 1);
  rows.sort((x, y) => band(x) - band(y) || x.jump - y.jump || x.start - y.start);
  return rows.map(({ start, jump }) => ({
    id: `number_line_jump:count_on_from-${start}-${start + jump}`,
    type: "number_line_jump",
    variant: "count_on_from",
    start,
    target: start + jump,
    step: jump,
    skills: ["number_sense.count_sequence"],
    // On Beaker's vines within ten; the teen lines are drawn as plain ticks from the start.
    cpa: start + jump <= 10 ? "concrete" : "pictorial",
    promptAudio: `count_on.${start}.${start + jump}`,
    misconceptionTags: [...PRODUCIBLE_NUMBER_LINE["number_line_jump:count_on_from"]],
  }));
}

/**
 * Vine Climb by Tens at Banana Grove (#8, K.CC.1): a vine with a knot every ten (`interval: 10`).
 * Beaker starts on a ten and climbs 1 to 3 more tens, or from 0 to any ten from 20 to 100. Easiest
 * first: the smaller target, and for one target the fewer tens to count.
 */
function decadesItems(): Activity[] {
  const rows: { start: number; target: number }[] = [];
  for (let target = 20; target <= 100; target += 10) rows.push({ start: 0, target });
  for (let start = 10; start <= 80; start += 10) {
    for (let tens = 1; tens <= 3; tens++) if (start + tens * 10 <= 100) rows.push({ start, target: start + tens * 10 });
  }
  rows.sort((x, y) => x.target - y.target || y.start - x.start);
  return rows.map(({ start, target }) => ({
    id: `number_line_jump:decades-${start}-${target}`,
    type: "number_line_jump",
    variant: "decades",
    start,
    target,
    step: target - start,
    interval: 10,
    skills: ["number_sense.count_sequence"],
    cpa: target <= 50 ? "concrete" : "pictorial",
    promptAudio: `decades.${start}.${target}`,
    misconceptionTags: [...PRODUCIBLE_NUMBER_LINE["number_line_jump:decades"]],
  }));
}

/**
 * Coconut Countdown at Banana Grove (#9, K.CC.2 counting back; one less): Beaker starts on vine 11 to
 * 20 and counts back 1 to 3. The default bed items already count back within ten (contract §2.2).
 * Easiest first: one back (one less) for every start, then two back, then three. Only a count back of
 * one is "one less" (K.CC.4c), so only those ten items also train it; counting back two or three is
 * number order alone. Counting back is no evidence of counting forward or by tens on its own (its
 * `supportOnly`), so number order is mastered only with a right answer on Start Here or Vine Climb.
 */
function countBackItems(): Activity[] {
  const items: Activity[] = [];
  for (let jump = 1; jump <= 3; jump++) {
    for (let start = 11; start <= 20; start++) {
      items.push({
        id: `number_line_jump:count_back-${start}-${start - jump}`,
        type: "number_line_jump",
        variant: "count_back",
        start,
        target: start - jump,
        step: -jump,
        skills: jump === 1 ? ["number_sense.count_sequence", "number_sense.one_more_less"] : ["number_sense.count_sequence"],
        cpa: jump <= 2 ? "concrete" : "pictorial",
        promptAudio: `count_back.${start}.${start - jump}`,
        misconceptionTags: [...PRODUCIBLE_NUMBER_LINE["number_line_jump:count_back"]],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged: Start Here, Vine Climb by Tens, Coconut
 * Countdown, each easiest first.
 */
export function numberLineVariants(): Activity[] {
  return [...countOnFromItems(), ...decadesItems(), ...countBackItems()];
}
