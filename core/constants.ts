/**
 * Product-level audio kill switch (Tyler, 2026-10-14: "get rid of the audio for
 * now"). While false the app makes no sound at all — no narration, no chimes —
 * and hides every audio control (speaker button, hint/correction replay, the Sound
 * setting). The `audio/` module and the persisted `settings.audio` value are kept,
 * so turning audio back on is this one line.
 */
export const AUDIO_FEATURE_ENABLED = false;

export const MASTERY_THRESHOLD = 0.95;

export const SUCCESS_BAND = { min: 0.75, max: 0.85 } as const;

/**
 * Miss count at which the hint ladder is allowed to escalate to a fully worked
 * example. The hard invariant (spec §8): the first miss NEVER auto-solves —
 * `ladderStep` maps 1→nudge, 2→strategy, 3→narrowed, and only >= this threshold
 * to "worked", so a child always gets at least three lighter scaffolds first.
 */
export const WORKED_EXAMPLE_THRESHOLD = 4;

/**
 * Celebration-beat durations (ms). The crux of the "not a flashcard" fix: after a
 * correct answer the machine sits in `celebrating` for this long so the feedback
 * beat actually renders before `advancing` fires `onComplete`. Reduced-motion /
 * calm mode shortens the beat (`*_CALM`) rather than removing it — a quieter
 * acknowledgement, not a jarring instant swap. Tap-to-continue can cut it short.
 */
export const CELEBRATE_MS = 1400;
export const CELEBRATE_MS_CALM = 900;

export const BKT_DEFAULTS = {
  pInit: 0.2,
  pTransit: 0.15,
  pSlip: 0.1,
  pGuess: 0.2,
} as const;

/**
 * DSR (Difficulty / Stability / Retrievability) fact scheduler — the FSRS-lite
 * memory model that replaces SM-2. SM-2 ratchets an "ease" factor that only ever
 * decreases on hard cards ("ease hell"); the DSR model instead mean-reverts
 * difficulty toward a baseline, so a fact the learner struggled with can recover
 * a growing review interval once they start getting it right.
 */
export const DSR_DEFAULTS = {
  targetRetention: 0.9, // schedule the next review when predicted recall hits this
  initStability: 1, // days
  minStability: 0.5, // days — interval floor (prevents collapse to zero)
  defaultDifficulty: 5, // [1,10] midpoint; difficulty mean-reverts toward this
  minDifficulty: 1,
  maxDifficulty: 10,
  difficultyStep: 1.5, // ± per review before mean reversion
  meanReversion: 0.2, // pull of difficulty back toward defaultDifficulty
  minGrowth: 1.3, // a correct review multiplies stability by at least this
  stabilityGain: 4, // extra stability gain when recall was hard (low R / high difficulty)
  lapseFactor: 0.4, // a lapse multiplies stability by this (then floored)
} as const;

/**
 * Online Elo calibration — the Duolingo-"Birdbrain" move. Per-item difficulty and
 * a per-learner ability are updated after every attempt (and replayable from the
 * attempts trace), so item selection uses the *observed* difficulty of each item
 * for this learner, not just BKT's static slip/guess. Units are logits; expected
 * success is the logistic of (ability − difficulty).
 */
export const CALIBRATION_DEFAULTS = {
  learningRate: 0.3, // Elo K-factor (logit step per attempt)
  initAbility: 0,
  initDifficulty: 0,
} as const;

/**
 * CPA (Concrete-Pictorial-Abstract) presentation policy. A child starts an
 * activity at its authored `cpa` level; the engine steps one level more abstract
 * once the item's primary skill is well learned, and reactively drops back toward
 * concrete on repeated misses (a struggling child should always be able to reach
 * for blocks). Fallback wins over progression when both apply.
 */
export const CPA_FALLBACK_MISSES = 2 as const; // misses before stepping one level toward concrete
export const CPA_PROGRESS_MASTERY = 0.7 as const; // pKnown above which to present one step more abstract

/**
 * Endless-level ladder (Kaernbach 1991 weighted up-down staircase). The rating
 * climbs by `hitStep` on a first-try success and falls by `missStep` on a miss;
 * the staircase settles where p·hitStep = (1 − p)·missStep, i.e. at
 * p = missStep / (hitStep + missStep) = 1 / (0.25 + 1) = 0.8 — the centre of
 * SUCCESS_BAND. One tier = four clean answers in a row; one miss = one tier back.
 *
 * Levels are a separate, MONOTONE counter (one level per `roundSize` finished
 * items) so the child's visible progress never goes backwards — only the hidden
 * difficulty adapts (non-punitive by design, see Non-negotiables).
 */
export const ENDLESS_DEFAULTS = {
  targetSuccess: 0.8,
  hitStep: 0.25,
  missStep: 1.0,
  /** Finished items per level. */
  roundSize: 5,
  /** Every Nth level is a "challenge level": items one tier harder. */
  challengeEvery: 5,
  /** Tier offset on challenge levels (tension). */
  challengeOffset: 1,
  /** Tier offset on the first item of an ordinary level (release / warm-up). */
  warmupOffset: -1,
  /** Recent problems (ids or signatures) the generator refuses to repeat. */
  recentWindow: 6,
} as const;

/** Selector tie tolerance: candidates this close to the best distance tie. */
export const SELECT_TIE_EPS = 0.001;

/** Curriculum items not repeated while anything else is playable (no-repeat window). */
export const RECENT_ITEM_WINDOW = 6;
