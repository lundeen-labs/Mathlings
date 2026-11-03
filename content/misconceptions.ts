import { TEN_FRAME_CORRECTIONS } from "./corrections/tenFrame";
import { MAKE_TEN_CORRECTIONS } from "./corrections/makeTen";
import { COMPARE_CORRECTIONS } from "./corrections/compare";
import { NUMBER_LINE_CORRECTIONS } from "./corrections/numberLine";
import { BASE_TEN_CORRECTIONS } from "./corrections/baseTen";
import { FACT_CORRECTIONS } from "./corrections/fact";
import { BALANCE_CORRECTIONS } from "./corrections/balance";

/**
 * Tag → child-friendly correction. On a wrong answer the engine diagnoses a
 * misconception id (`player/diagnose`), looks it up here, and speaks/shows the
 * correction — naming the misconception ("you compared the wrong digit"), never
 * just "wrong" (spec §4.3, §8). Copy is **process praise** (Dweck): it talks
 * about the strategy/what to look at, never the child's ability.
 *
 * `cpaHint` tells the player whether to drop the child back to a more concrete
 * CPA level: the conceptual reversals (a swapped place value, "= means answer
 * goes here", choosing the smaller set, filling to ten instead of finding the
 * gap, adding when the jump goes back) need the concrete model again; ordinary
 * count slips (off-by-one) only need a nudge, so they `stay`.
 */
export interface Correction {
  tag: string;
  /** Spoken line for pre-readers (Howler narration layer). */
  speech: string;
  /** On-screen line — color is never the only signal; pairs with `icon`. */
  caption: string;
  /** A single glyph reinforcing the message (color + icon, never color alone). */
  icon: string;
  cpaHint: "drop-to-concrete" | "stay";
}

/**
 * Every correction, keyed by tag. Each family's tags live in `corrections/<family>.ts`, so a family
 * package adds its own tags without editing this file; the spread order fixes the key order.
 */
export const CORRECTIONS: Record<string, Correction> = {
  ...TEN_FRAME_CORRECTIONS,
  ...MAKE_TEN_CORRECTIONS,
  ...COMPARE_CORRECTIONS,
  ...NUMBER_LINE_CORRECTIONS,
  ...BASE_TEN_CORRECTIONS,
  ...FACT_CORRECTIONS,
  ...BALANCE_CORRECTIONS,
};

/** Look up a correction; tolerant of an undefined tag (generic-feedback path). */
export function correctionFor(tag: string | undefined): Correction | undefined {
  if (tag === undefined) return undefined;
  return CORRECTIONS[tag];
}
