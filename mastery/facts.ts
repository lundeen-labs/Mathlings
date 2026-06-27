import { DSR_DEFAULTS } from "../core/constants";

const DAY = 86_400_000;

/**
 * Per-fact spaced-repetition state under the DSR (Difficulty / Stability /
 * Retrievability) model — an FSRS-lite scheduler. This replaces the old SM-2
 * scheduler (which Anki itself retired in 2023): SM-2's single "ease" multiplier
 * only ratchets downward on hard cards and traps them at a tiny interval forever
 * ("ease hell"). Here difficulty mean-reverts toward a baseline, so a fact the
 * learner kept missing recovers a growing interval once recall returns.
 *
 *  - stability:  days until predicted recall falls to the target retention.
 *  - difficulty: [1,10], how hard this fact is for this learner; mean-reverts to 5.
 *  - retrievability (derived): predicted P(recall) right now, = target^(elapsed/stability).
 */
export interface FactState {
  factId: string;
  stability: number;
  difficulty: number;
  lastReviewedAt: number;
  dueAt: number;
  reps: number;
}

const clampDifficulty = (d: number): number =>
  Math.min(DSR_DEFAULTS.maxDifficulty, Math.max(DSR_DEFAULTS.minDifficulty, d));

export function initFact(factId: string, now: number): FactState {
  return {
    factId,
    stability: DSR_DEFAULTS.initStability,
    difficulty: DSR_DEFAULTS.defaultDifficulty,
    lastReviewedAt: now,
    dueAt: now, // due immediately — a new fact needs its first practice
    reps: 0,
  };
}

/** Predicted probability of recall right now: target^(elapsedDays / stability).
 *  Equals the target retention exactly one stability-period after review. */
export function factRetrievability(state: FactState, now: number): number {
  const elapsedDays = Math.max(0, (now - state.lastReviewedAt) / DAY);
  return Math.pow(DSR_DEFAULTS.targetRetention, elapsedDays / state.stability);
}

/**
 * Update a fact after a graded review. `recalled` is the boolean outcome (the
 * session's first-try correctness). Schedules the next review one stability-
 * period out, i.e. when predicted recall is back down to the target retention.
 */
export function reviewFact(state: FactState, recalled: boolean, now: number): FactState {
  const r = factRetrievability(state, now);

  // Difficulty: ease down on success / up on lapse, then mean-revert toward baseline.
  let difficulty = state.difficulty + (recalled ? -DSR_DEFAULTS.difficultyStep : DSR_DEFAULTS.difficultyStep);
  difficulty += DSR_DEFAULTS.meanReversion * (DSR_DEFAULTS.defaultDifficulty - difficulty);
  difficulty = clampDifficulty(difficulty);

  let stability: number;
  if (recalled) {
    // Bigger reinforcement when the fact is hard (high difficulty) and recall was
    // barely holding (low r). Always at least minGrowth, so successes compound.
    const easeFactor = (DSR_DEFAULTS.maxDifficulty + 1 - state.difficulty) / DSR_DEFAULTS.maxDifficulty;
    const inc = 1 + DSR_DEFAULTS.stabilityGain * easeFactor * (1 - r);
    stability = state.stability * Math.max(inc, DSR_DEFAULTS.minGrowth);
  } else {
    stability = state.stability * DSR_DEFAULTS.lapseFactor;
  }
  stability = Math.max(DSR_DEFAULTS.minStability, stability);

  return {
    ...state,
    stability,
    difficulty,
    lastReviewedAt: now,
    dueAt: now + stability * DAY, // next review when recall ≈ target retention
    reps: state.reps + 1,
  };
}

export function dueFacts(states: FactState[], now: number): FactState[] {
  return states.filter((s) => s.dueAt <= now);
}
