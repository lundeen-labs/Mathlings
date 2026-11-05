/**
 * Synthetic items of Wave 1b's eight kinds, for the tests that hold the kernel, the oracle, the strategy
 * tags and the evidence rule to the contract (`docs/curriculum/delivery/wave-1b.md` §3.1 F4) before any
 * package ships items. Each is shaped as the content rules ask (`content/index.ts` `checkKind`), but none
 * is content: the session never serves them. Test-only: no app module imports this file.
 */

import type { Activity, ActivityOf } from "../core/types";

const base = { cpa: "concrete" as const, promptAudio: "p" };

/** Hop Off the Log: 7 frogs on the log, 2 hop off, how many are left? */
export const SEPARATE: ActivityOf<"ten_frame_build"> = {
  ...base,
  id: "ten_frame_build:separate-7-2",
  skills: ["operations.join_separate_10"],
  type: "ten_frame_build",
  variant: "separate",
  prefill: 7,
  target: 5,
  frames: 1,
};

/** Nest Story: 3 birds sleep in the nest, 2 more fly in, how many now? */
export const STORY: ActivityOf<"ten_frame_build"> = {
  ...base,
  id: "ten_frame_build:story-3-5",
  skills: ["operations.story_problems_10"],
  type: "ten_frame_build",
  variant: "story",
  prefill: 3,
  target: 5,
  frames: 1,
};

/** Pond Reflection: a near double, 3 + 4. */
export const DOUBLE: ActivityOf<"ten_frame_build"> = {
  ...base,
  id: "ten_frame_build:double-3-4",
  skills: ["fluency.doubles_near"],
  type: "ten_frame_build",
  variant: "double",
  addends: [3, 4],
  target: 7,
  frames: 1,
};

/** Count On From the Bigger: "2 + 7", written smaller first. */
export const COUNT_ON: ActivityOf<"number_line_jump"> = {
  ...base,
  id: "number_line_jump:count_on-2-7",
  skills: ["fluency.count_on", "fluency.add_within_20"],
  type: "number_line_jump",
  variant: "count_on",
  start: 2,
  step: 7,
  target: 9,
};

/** Another Way to Build: make 34 with only 2 tens. */
export const ANOTHER_WAY: ActivityOf<"base_ten_compose"> = {
  ...base,
  id: "base_ten_compose:another_way-34",
  skills: ["place_value.two_digit"],
  type: "base_ten_compose",
  variant: "another_way",
  value: 34,
  tens: 2,
  supply: { rods: 3, units: 14 },
};

/** Fair Seesaw?: "3 + 4 = 7 + 2", so the right side goes down. */
export const TRUE_FALSE: ActivityOf<"balance_equation"> = {
  ...base,
  id: "balance_equation:true_false-3+4-7+2",
  skills: ["equality.relation"],
  type: "balance_equation",
  variant: "true_false",
  left: { left: 3, op: "+", right: 4 },
  right: { left: 7, op: "+", right: 2 },
  missing: "right",
};

/** Which Is Heavier?: a basket of 3 against a sack of 1, which is lighter? */
export const HEAVIER: ActivityOf<"balance_equation"> = {
  ...base,
  id: "balance_equation:heavier-basket-3-sack-1-lighter",
  skills: ["measurement.attributes"],
  type: "balance_equation",
  variant: "heavier",
  left: 3,
  right: 1,
  missing: "right",
  objects: ["basket", "sack"],
  ask: "lighter",
};

/** Jaguar Spots: five spots on a die; the third card (index 2) shows five on fingers. */
export const SPOTS: ActivityOf<"compare_quantity"> = {
  ...base,
  id: "compare_quantity:spots-5-dice",
  skills: ["number_sense.subitize"],
  type: "compare_quantity",
  variant: "spots",
  a: 5,
  b: 6,
  targetForm: "dice",
  scatterSeed: 1,
  options: [
    { count: 4, form: "row", seed: 1 },
    { count: 6, form: "dice", seed: 2 },
    { count: 5, form: "fingers", seed: 3 },
    { count: 3, form: "frame", seed: 4 },
  ],
};

/** A Count On From the Bigger item, "start + step", as content writes it (the first addend as written first). */
export function countOnItem(start: number, step: number): ActivityOf<"number_line_jump"> {
  return { ...COUNT_ON, id: `number_line_jump:count_on-${start}-${step}`, start, step, target: start + step };
}

/**
 * Twelve count on items, easiest first, the two orders interleaved (smaller first, then bigger first, at
 * each sum): six within 10 and six past it, so both facets reach the hardest third of the ladder.
 */
export const COUNT_ON_LADDER: readonly ActivityOf<"number_line_jump">[] = (
  [[1, 4], [2, 5], [3, 6], [2, 9], [3, 12], [1, 17]] as const
).flatMap(([small, big]) => [countOnItem(small, big), countOnItem(big, small)]);

/** All eight, in `VARIANTS` order by type. */
export const WAVE_1B_SAMPLES: readonly Activity[] = [SEPARATE, DOUBLE, STORY, COUNT_ON, ANOTHER_WAY, TRUE_FALSE, HEAVIER, SPOTS];
