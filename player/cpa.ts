import type { CpaLevel } from "../core/types";
import { CPA_FALLBACK_MISSES, CPA_PROGRESS_MASTERY } from "../core/constants";

/**
 * CPA (Concrete-Pictorial-Abstract) presentation policy — pure, framework-free.
 *
 * A child starts an activity at its authored CPA level. Once the underlying skill
 * is well learned the engine presents it one step more abstract; on repeated
 * misses it drops one (or more) steps back toward concrete so a struggling child
 * can always reach for blocks (spec §4.3). All transitions clamp within the
 * ordered triple [concrete, pictorial, abstract].
 */

const ORDER: CpaLevel[] = ["concrete", "pictorial", "abstract"];

function shift(level: CpaLevel, delta: number): CpaLevel {
  const i = ORDER.indexOf(level);
  const clamped = Math.max(0, Math.min(ORDER.length - 1, i + delta));
  return ORDER[clamped];
}

/** Step one level toward concrete (pictorial→concrete, abstract→pictorial, concrete→concrete). */
export function fallbackLevel(current: CpaLevel): CpaLevel {
  return shift(current, -1);
}

/** Step one level toward abstract (concrete→pictorial, pictorial→abstract, abstract→abstract). */
export function progressLevel(current: CpaLevel): CpaLevel {
  return shift(current, +1);
}

export interface EffectiveLevelArgs {
  /** activity.cpa — the authored start level. */
  authored: CpaLevel;
  /** pKnown for the item's primary skill, or undefined when no estimate exists. */
  skillMastery: number | undefined;
  missCount: number;
  /** "show me with blocks" pressed — always force concrete. */
  forcedConcrete: boolean;
}

/**
 * Resolve the CPA level to actually render an item at.
 *
 * Precedence (documented intentionally):
 *   1. `forcedConcrete` short-circuits to "concrete" — an explicit request wins.
 *   2. Otherwise start from `authored`, then apply progression: if mastery is
 *      known and strictly above CPA_PROGRESS_MASTERY, step ONE level more abstract.
 *   3. Then apply reactive fallback ON TOP of the progressed level:
 *        missCount >= 2 * CPA_FALLBACK_MISSES  -> force "concrete"
 *        missCount >= CPA_FALLBACK_MISSES      -> step one level toward concrete
 *
 * Fallback is applied AFTER progression, so when both fire the fallback wins —
 * a struggling child drops toward concrete regardless of their mastery estimate.
 */
export function effectiveLevel(args: EffectiveLevelArgs): CpaLevel {
  const { authored, skillMastery, missCount, forcedConcrete } = args;

  if (forcedConcrete) return "concrete";

  // Progression first.
  let level = authored;
  if (skillMastery !== undefined && skillMastery > CPA_PROGRESS_MASTERY) {
    level = progressLevel(level);
  }

  // Reactive fallback wins over progression.
  if (missCount >= 2 * CPA_FALLBACK_MISSES) return "concrete";
  if (missCount >= CPA_FALLBACK_MISSES) level = fallbackLevel(level);

  return level;
}
