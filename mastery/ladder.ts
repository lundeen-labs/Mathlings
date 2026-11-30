/**
 * # Endless ladder — adaptive difficulty + never-ending levels
 *
 * ## Overview
 * Two small pure models drive the endless phase of a session:
 *
 * 1. **Difficulty ladder (per activity kind).** A Kaernbach (1991) weighted
 *    up-down staircase on a continuous rating `r ≥ 0`: a first-try success adds
 *    `hitStep`, a miss subtracts `missStep`. The stationary point satisfies
 *    `p · hitStep = (1 − p) · missStep`, so with 0.25 / 1.0 the child settles at
 *    p = 0.8 success — the centre of the [0.75, 0.85] desirable-difficulty band the
 *    curriculum selector also targets. The served tier is `⌊r⌋` (plus pacing).
 * 2. **Level counter (per region).** `level = 1 + ⌊finished / roundSize⌋` —
 *    strictly monotone, so the visible number only ever goes up (non-punitive);
 *    only the hidden tier adapts. Every `challengeEvery`-th level is a challenge
 *    level (+1 tier) and the first item of an ordinary level is a warm-up (−1
 *    tier): the tension/release sawtooth endless games use to avoid a flat grind.
 *
 * ## Principles
 * - **The attempts trace is the source of truth.** Ladders are rebuilt by
 *   replaying the on-device trace (like the Elo model), so there is no new store,
 *   no migration, and a restored backup restores the ladders too.
 * - **Dependency inversion.** This module never imports content: the caller passes
 *   `kindOf(activityId)` (which ids are endless and for which kind) and the
 *   per-kind start rating.
 */

import { ENDLESS_DEFAULTS } from "../core/constants";
import type { Attempt } from "../core/types";

export interface LadderState {
  /** Continuous difficulty rating; the served tier is ⌊rating⌋. */
  rating: number;
  /** Endless items answered on this ladder (diagnostics / UI). */
  answered: number;
}

export interface LadderParams {
  hitStep: number;
  missStep: number;
}

const DEFAULT_PARAMS: LadderParams = {
  hitStep: ENDLESS_DEFAULTS.hitStep,
  missStep: ENDLESS_DEFAULTS.missStep,
};

export function initLadder(startTier: number): LadderState {
  return { rating: Math.max(0, startTier), answered: 0 };
}

/**
 * One staircase step. `cap` bounds the rating (e.g. two-digit facts stay locked
 * until place value is mastered); the floor is 0.
 */
export function updateLadder(
  state: LadderState,
  correct: boolean,
  cap: number = Number.POSITIVE_INFINITY,
  params: LadderParams = DEFAULT_PARAMS,
): LadderState {
  const raw = correct ? state.rating + params.hitStep : state.rating - params.missStep;
  // The cap is a tier index, so the rating may sit anywhere inside that tier
  // (the 1e-6 margin is far wider than tierOf's 1e-9 rounding guard).
  const ceiling = Number.isFinite(cap) ? cap + 1 - 1e-6 : Number.POSITIVE_INFINITY;
  return { rating: Math.max(0, Math.min(ceiling, raw)), answered: state.answered + 1 };
}

export function tierOf(state: LadderState): number {
  return Math.max(0, Math.floor(state.rating + 1e-9));
}

/** The equilibrium success rate of a staircase: missStep / (hitStep + missStep). */
export function equilibriumSuccess(params: LadderParams = DEFAULT_PARAMS): number {
  return params.missStep / (params.hitStep + params.missStep);
}

/**
 * Rebuild every kind's ladder by replaying the trace in timestamp order.
 * `kindOf` returns the ladder key for an endless attempt (null = curriculum);
 * `capOf` is the learner's CURRENT tier cap per kind (applied on every replayed
 * step, exactly as the live update applies it).
 */
export function replayLadders<K extends string>(
  attempts: readonly Attempt[],
  kindOf: (activityId: string) => K | null,
  startTier: (kind: K) => number,
  capOf: (kind: K) => number = () => Number.POSITIVE_INFINITY,
): Map<K, LadderState> {
  const ladders = new Map<K, LadderState>();
  const ordered = [...attempts].sort((a, b) => a.ts - b.ts);
  for (const a of ordered) {
    const kind = kindOf(a.activityId);
    if (kind === null) continue;
    const prev = ladders.get(kind) ?? initLadder(startTier(kind));
    ladders.set(kind, updateLadder(prev, a.correct, capOf(kind)));
  }
  return ladders;
}

// --------------------------------------------------------------- levels ----

export interface LevelProgress {
  /** 1-based level number; never decreases. */
  level: number;
  /** Items finished inside the current level, in [0, roundSize). */
  inLevel: number;
  roundSize: number;
  /** True on challenge levels (every `challengeEvery`-th). */
  challenge: boolean;
}

export function levelProgress(
  finished: number,
  roundSize: number = ENDLESS_DEFAULTS.roundSize,
  challengeEvery: number = ENDLESS_DEFAULTS.challengeEvery,
): LevelProgress {
  const n = Math.max(0, Math.floor(finished));
  const level = 1 + Math.floor(n / roundSize);
  return { level, inLevel: n % roundSize, roundSize, challenge: level % challengeEvery === 0 };
}

/**
 * Pacing offset added to the ladder tier for the next item: +challengeOffset on
 * challenge levels, warmupOffset on the first item of an ordinary level, else 0.
 */
export function pacingOffset(progress: LevelProgress): number {
  if (progress.challenge) return ENDLESS_DEFAULTS.challengeOffset;
  if (progress.inLevel === 0) return ENDLESS_DEFAULTS.warmupOffset;
  return 0;
}
