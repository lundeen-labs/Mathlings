import { CALIBRATION_DEFAULTS } from "../core/constants";
import type { Attempt } from "../core/types";

/**
 * Online Elo calibration — Mathlings' take on Duolingo's "Birdbrain". After every
 * attempt, the learner's ability and the answered item's difficulty are nudged
 * toward each other by the outcome (an Elo update), so item selection can use the
 * *observed* difficulty of each item for this learner instead of relying solely
 * on BKT's static slip/guess. The model is fully reconstructible by replaying the
 * on-device attempts trace (`fromAttempts`), so it needs no separate persistence —
 * the trace is the single source of truth.
 *
 * Units are logits; expected success is the logistic of (ability − difficulty).
 */
export interface EloModel {
  ability: number;
  difficulty: Map<string, number>;
}

export function initElo(): EloModel {
  return { ability: CALIBRATION_DEFAULTS.initAbility, difficulty: new Map() };
}

const logistic = (x: number): number => 1 / (1 + Math.exp(-x));

/**
 * The difficulty-map key for an activity id. Curriculum ids are their own key;
 * endless ids (`endless:<kind>:t<tier>:<signature>`) collapse to `<kind>:t<tier>`
 * so the model calibrates each generated TIER (a reusable difficulty bucket)
 * instead of growing one never-revisited entry per random problem.
 */
export function calibrationKey(activityId: string): string {
  const m = /^(endless:[a-z_]+:t\d+):/.exec(activityId);
  return m === null ? activityId : m[1];
}

/** Predicted P(success) of `activityId` for the current ability. */
export function expectedSuccess(model: EloModel, activityId: string): number {
  const d = model.difficulty.get(calibrationKey(activityId)) ?? CALIBRATION_DEFAULTS.initDifficulty;
  return logistic(model.ability - d);
}

/**
 * Apply one graded attempt. Ability rises and item difficulty falls on success
 * (and vice-versa) by the prediction error — the standard Elo/Rasch online step.
 * Returns a new model; the input is left unmodified except for the difficulty Map
 * entry of this item (cloned-on-write semantics are unnecessary for our use).
 */
export function updateElo(model: EloModel, activityId: string, correct: boolean): EloModel {
  const k = CALIBRATION_DEFAULTS.learningRate;
  const key = calibrationKey(activityId);
  const d = model.difficulty.get(key) ?? CALIBRATION_DEFAULTS.initDifficulty;
  const expected = logistic(model.ability - d);
  const outcome = correct ? 1 : 0;
  const error = outcome - expected;

  const difficulty = new Map(model.difficulty);
  difficulty.set(key, d - k * error); // item gets easier when answered right
  return { ability: model.ability + k * error, difficulty };
}

/** Rebuild the model by replaying a trace in timestamp order (deterministic). */
export function fromAttempts(attempts: Attempt[]): EloModel {
  const ordered = [...attempts].sort((a, b) => a.ts - b.ts);
  let model = initElo();
  for (const a of ordered) model = updateElo(model, a.activityId, a.correct);
  return model;
}
