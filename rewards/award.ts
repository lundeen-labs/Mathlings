import { isMastered } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";
import { MATHLINGS, type Mathling } from "./catalog";

/**
 * Every Mathling whose bound skill is currently mastered. Pure function of
 * mastery state — deterministic, no randomness (spec §12: no variable-ratio
 * rewards). A skill counts as mastered when its BKT P(known) ≥ MASTERY_THRESHOLD.
 */
export function earnedMathlings(mastery: MasteryState): Mathling[] {
  return MATHLINGS.filter((m) => {
    const state = mastery[m.skill];
    return state != null && isMastered(state);
  });
}

/**
 * The Mathlings the learner has just earned but does not yet own — i.e. the
 * award to surface and persist after a mastery update. `owned` is the set of
 * already-collected Mathling ids (from the `collection` store).
 */
export function newlyEarned(mastery: MasteryState, owned: ReadonlySet<string>): Mathling[] {
  return earnedMathlings(mastery).filter((m) => !owned.has(m.id));
}
