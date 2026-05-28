import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, SUCCESS_BAND } from "../core/constants";
import type { BktParams, BktState } from "./bkt";

export type MasteryState = Record<SkillId, BktState>;

export function predictSuccess(state: BktState, params: BktParams = BKT_DEFAULTS): number {
  return state.pKnown * (1 - params.pSlip) + (1 - state.pKnown) * params.pGuess;
}

export function selectNextItem(
  candidates: Activity[],
  mastery: MasteryState,
  params: BktParams = BKT_DEFAULTS,
): Activity | null {
  if (candidates.length === 0) return null;
  const target = (SUCCESS_BAND.min + SUCCESS_BAND.max) / 2;

  let best: Activity | null = null;
  let bestDist = Infinity;
  for (const candidate of candidates) {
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
