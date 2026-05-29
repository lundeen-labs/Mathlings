import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, SUCCESS_BAND } from "../core/constants";
import type { BktParams, BktState } from "./bkt";
import { isMastered } from "./bkt";
import { isUnlocked } from "./dag";

export type MasteryState = Record<SkillId, BktState>;

export function predictSuccess(state: BktState, params: BktParams = BKT_DEFAULTS): number {
  return state.pKnown * (1 - params.pSlip) + (1 - state.pKnown) * params.pGuess;
}

/** Skills the learner has mastered, derived from BKT state by P(known) >= threshold. */
function masteredSet(mastery: MasteryState): Set<SkillId> {
  const set = new Set<SkillId>();
  for (const skill of Object.keys(mastery) as SkillId[]) {
    if (isMastered(mastery[skill])) set.add(skill);
  }
  return set;
}

export function selectNextItem(
  candidates: Activity[],
  mastery: MasteryState,
  params: BktParams = BKT_DEFAULTS,
): Activity | null {
  if (candidates.length === 0) return null;
  const target = (SUCCESS_BAND.min + SUCCESS_BAND.max) / 2;

  // Spec §157: select among unlocked, non-mastered skills. A candidate is
  // playable only if every skill it exercises is unlocked (all prerequisites
  // mastered) AND not every skill is already mastered (nothing left to learn).
  const mastered = masteredSet(mastery);
  const playable = candidates.filter(
    (c) =>
      c.skills.every((s) => isUnlocked(s, mastered)) &&
      !c.skills.every((s) => mastered.has(s)),
  );
  if (playable.length === 0) return null;

  let best: Activity | null = null;
  let bestDist = Infinity;
  for (const candidate of playable) {
    const preds = candidate.skills.map((s) =>
      predictSuccess(mastery[s] ?? { pKnown: params.pInit }, params),
    );
    const mean = preds.reduce((a, b) => a + b, 0) / preds.length;
    const dist = Math.abs(mean - target);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}
