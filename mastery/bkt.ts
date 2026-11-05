import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";

export interface BktParams {
  pInit: number;
  pTransit: number;
  pSlip: number;
  pGuess: number;
}

export interface BktState {
  pKnown: number;
}

export function initBkt(params: BktParams = BKT_DEFAULTS): BktState {
  return { pKnown: params.pInit };
}

export function updateBkt(state: BktState, correct: boolean, params: BktParams = BKT_DEFAULTS): BktState {
  const { pSlip, pGuess, pTransit } = params;
  const p = state.pKnown;

  const numerator = correct ? p * (1 - pSlip) : p * pSlip;
  const denominator = correct
    ? p * (1 - pSlip) + (1 - p) * pGuess
    : p * pSlip + (1 - p) * (1 - pGuess);

  const posterior = denominator === 0 ? p : numerator / denominator;
  const learn = correct ? pTransit : 0;
  const pKnownNext = posterior + (1 - posterior) * learn;

  return { pKnown: Math.min(1, Math.max(0, pKnownNext)) };
}

export function isMastered(state: BktState, threshold = MASTERY_THRESHOLD): boolean {
  return state.pKnown >= threshold;
}

/**
 * How many right answers in a row take a skill from its prior to mastery with these parameters (the
 * guess is the kind's, `mastery/kinds.ts` `bktParamsFor`): no learner can master it in fewer. A built
 * answer (guess one in ten) takes 2, a three-way choice (one in three) 4, and Count On From the Bigger's
 * start (one in two, contract `wave-1b.md` E14) 6. Infinity when the answers never get there (a guess as
 * likely as knowing it). Pure.
 */
export function rightAnswersToMaster(params: BktParams = BKT_DEFAULTS, threshold = MASTERY_THRESHOLD): number {
  let state = initBkt(params);
  for (let n = 0; n <= 1000; n += 1) {
    if (isMastered(state, threshold)) return n;
    state = updateBkt(state, true, params);
  }
  return Number.POSITIVE_INFINITY;
}
