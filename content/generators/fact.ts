import type { Activity } from "../../core/types";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  // 1. Addition facts within 20, easiest first (the order the skill's ladder climbs): sums to 10,
  // then the zero facts (nothing to count on), then sums past 10. Sums to 10 start pictorial (the
  // fact drawn as dots to count) and fade to the bare equation as the skill grows.
  const additions: [number, number][] = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) additions.push([a, b]);
  const rank = ([a, b]: [number, number]) => (a + b > 10 ? 2 : a === 0 || b === 0 ? 1 : 0);
  additions.sort((x, y) => rank(x) - rank(y) || x[0] + x[1] - (y[0] + y[1]) || x[0] - y[0]);
  for (const [a, b] of additions) {
    items.push({
      id: `fact:${a}+${b}`,
      type: "fact_recall",
      fact: [a, "+", b],
      skills: ["fluency.add_within_20"],
      cpa: a + b <= 10 && a > 0 && b > 0 ? "pictorial" : "abstract",
      promptAudio: `fact.${a}.add.${b}`,
      misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
    });
  }
  // 2. Subtraction facts within 20
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a - b < 0) continue;
      items.push({
        id: `fact:${a}-${b}`,
        type: "fact_recall",
        fact: [a, "-", b],
        skills: ["fluency.add_within_20"],
        cpa: "abstract",
        promptAudio: `fact.${a}.sub.${b}`,
        misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
      });
    }
  }
  return items;
}
