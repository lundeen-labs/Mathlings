import type { Activity } from "../../core/types";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";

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
      misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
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
        misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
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
        misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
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
        misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
      });
    }
  }
  return items;
}
