import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_TEN_FRAME } from "../../player/diagnosers/tenFrame";

/**
 * The ten-frame family's kinds, by their catalogue names (`docs/curriculum/architecture.md` §4). A
 * pending kind is declared but not built: it has no items, and `validateContent` rejects an item of
 * it. The family package clears `pending` when the kind ships its items, diagnosis, hints and copy.
 */
export const TEN_FRAME_KIND_META: Record<KindKeyOf<"ten_frame_build">, KindMeta> = {
  "ten_frame_build:default": { name: "Fill the Basket", row: 1, minItems: { count: 20, reason: "one board per count, 1 to 20" } },
  "ten_frame_build:chain": { name: "Barrel of Monkeys", row: 2, minItems: { count: 8, reason: "two chains of five hold 3 to 10 monkeys" } },
  "ten_frame_build:scatter": { name: "Firefly Count", row: 3 },
  "ten_frame_build:fill_to": { name: "One More Banana", row: 4 },
  "ten_frame_build:join": { name: "Hop On the Log", row: 30 },
  // Wave 1b (contract wave-1b.md E2): declared by the foundation, built by the family package.
  "ten_frame_build:separate": { name: "Hop Off the Log", row: 31, pending: true },
  "ten_frame_build:double": { name: "Pond Reflection", row: 36, pending: true },
  "ten_frame_build:story": { name: "Nest Story", row: 50, pending: true },
};

export function tenFrameBuildItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 1; target <= 20; target++) {
    items.push({
      id: `ten_frame_build:${target}`,
      type: "ten_frame_build",
      target,
      frames: target > 10 ? 2 : 1,
      // Building small quantities is the root counting skill; 6-10 is cardinality;
      // >10 seeds teen place value. The root must carry content or a brand-new
      // learner has nothing unlocked to start on.
      skills: target <= 5 ? ["number_sense.count"] : target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"],
      cpa: "concrete",
      promptAudio: `build.${target}`,
      misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:default"]],
    });
    // Barrel of Monkeys, beside the banana basket at the same size: the same count, built as two
    // chains of five monkeys hooked from a branch (Banana Grove's own game).
    if (target >= 3 && target <= 10) {
      items.push({
        id: `ten_frame_build:chain-${target}`,
        type: "ten_frame_build",
        variant: "chain",
        target,
        frames: 1,
        layout: "chain",
        skills: target <= 5 ? ["number_sense.count"] : ["number_sense.cardinality"],
        cpa: "concrete",
        promptAudio: `chain.${target}`,
        misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:chain"]],
      });
    }
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged. Each kind's items are a range ladder, easiest
 * first, and each kind trains its own home skill, so the three ladders never interleave.
 */
export function tenFrameVariants(): Activity[] {
  return [...fireflyCountItems(), ...oneMoreBananaItems(), ...hopOnTheLogItems()];
}

/** How many different scatters each Firefly Count total is shown in. */
export const FIREFLY_LAYOUTS = 3;

/**
 * Firefly Count (#3, K.CC.5: count up to ten things in a scattered arrangement, then say how many).
 * Fireflies sit scattered in the dusk meadow; the child taps each one as they count it, and it flies
 * into a ten-frame (an ungraded organiser), then taps the numeral. Totals 2 to 10 (one firefly is not
 * a scatter), each in {@link FIREFLY_LAYOUTS} scatters so a total is never one memorised picture.
 * `scatterSeed` is unique per item: the scene draws an item's scatter from it alone.
 */
function fireflyCountItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 2; target <= 10; target++) {
    for (let layout = 1; layout <= FIREFLY_LAYOUTS; layout++) {
      items.push({
        id: `ten_frame_build:scatter-${target}-${layout}`,
        type: "ten_frame_build",
        variant: "scatter",
        target,
        frames: 1,
        scatterSeed: target * 10 + layout,
        skills: ["number_sense.cardinality"],
        cpa: "concrete",
        promptAudio: `scatter.${target}.${layout}`,
        misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:scatter"]],
      });
    }
  }
  return items;
}

/** The (prefill, target) pairs of One More Banana, a range ladder: to 5, to 10, then to 20. */
function oneMoreLessPairs(): [number, number][] {
  const pairs: [number, number][] = [];
  const band = (lo: number, hi: number) => {
    // One more before one less inside a band: counting on is met before counting back.
    for (let n = lo; n < hi; n++) pairs.push([n, n + 1]);
    for (let n = lo + 1; n <= hi; n++) {
      // 20 to 19 would start with both frames full, so no banana would be left to add: taking one
      // away would be the only move, which gives the direction away.
      if (n < 20) pairs.push([n, n - 1]);
    }
  };
  band(1, 5);
  band(5, 10);
  band(10, 20);
  return pairs;
}

/**
 * One More Banana (#4, K.CC.4c: the next number is one more). Sage's basket starts with `prefill`
 * bananas the child may take out again (removable prefill); the ask names the target, one more or one
 * less, and the child adds one or takes one away. The answer is the whole basket, prefill included. A
 * basket of ten or more is two frames, so even a full first frame leaves room to add (the direction is
 * never forced by the board). Past ten the basket starts drawn as dots, so a child who knows one more
 * and one less to ten meets "14 + 1 = ?" next; a miss drops it back to bananas.
 */
function oneMoreBananaItems(): Activity[] {
  return oneMoreLessPairs().map(([prefill, target]) => ({
    id: `ten_frame_build:fill_to-${prefill}-${target}`,
    type: "ten_frame_build",
    variant: "fill_to",
    target,
    prefill,
    frames: Math.max(prefill, target) >= 10 ? 2 : 1,
    skills: ["number_sense.one_more_less"],
    cpa: Math.max(prefill, target) > 10 ? "pictorial" : "concrete",
    promptAudio: `fill_to.${prefill}.${target}`,
    misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:fill_to"]],
  }));
}

/**
 * Hop On the Log (#30, K.OA.1 and K.OA.2: add to, as a story). `prefill` little frogs already sit on
 * Zen's log (locked, counted in the total); the child helps `target - prefill` more hop on. The answer
 * is every frog on the log. Every pair 1 <= prefill < target <= 10, totals to 5 first, and inside a
 * total the smallest hop first (adding one is counting on by one). Totals of 8 to 10 start drawn as
 * dots, so a child who knows the smaller joins meets the sentence ("6 + 3 = ?") next.
 */
function hopOnTheLogItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 2; target <= 10; target++) {
    for (let added = 1; added < target; added++) {
      const prefill = target - added;
      items.push({
        id: `ten_frame_build:join-${prefill}-${target}`,
        type: "ten_frame_build",
        variant: "join",
        target,
        prefill,
        frames: 1,
        // Adding to only. Each one is told as a little story, but the board grades the frogs the child adds,
        // never the answer to the story ("how many now?"), so it is no evidence of story problems (K.OA.2)
        // until that question is asked and graded (an owner decision, `docs/curriculum/architecture.md` §6).
        skills: ["operations.join_separate_10"],
        cpa: target >= 8 ? "pictorial" : "concrete",
        promptAudio: `join.${prefill}.${target}`,
        misconceptionTags: [...PRODUCIBLE_TEN_FRAME["ten_frame_build:join"]],
      });
    }
  }
  return items;
}
