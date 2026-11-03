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
  "number_line_jump:count_on_from": { name: "Start Here", row: 7, pending: true },
  "number_line_jump:decades": { name: "Vine Climb by Tens", row: 8, pending: true },
  "number_line_jump:count_back": { name: "Coconut Countdown", row: 9, pending: true },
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
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Empty until the first of them ships.
 */
export function numberLineVariants(): Activity[] {
  return [];
}
