/**
 * The companion's mood — a pure reducer so the creature's behaviour is tested
 * without rendering. Two layers:
 *  - a BASE mood that follows the activity lifecycle (thinking while a hint is up,
 *    cheering through the celebration beat, otherwise relaxed), and
 *  - a short TRANSIENT reaction to what the child's hands just did (watching the
 *    piece they lifted, a happy munch when it lands, a shrug when it goes home).
 * The component settles a transient back to the base after a beat.
 *
 * Deliberately NOT a correctness oracle: the companion reacts to actions, never to
 * whether the board is currently right, so a child cannot "watch the creature until
 * it smiles" instead of counting.
 */

import type { SceneEvent } from "../interaction/scene";
import type { ActivityPhase } from "../player/lifecycle";

export type Mood = "idle" | "watch" | "munch" | "shrug" | "think" | "cheer";

export interface CompanionState {
  base: Mood;
  mood: Mood;
  /** Increments on every transient reaction — keys the CSS reaction animation. */
  pulse: number;
}

export type CompanionSignal =
  | { type: "phase"; phase: ActivityPhase["name"] }
  | { type: "scene"; ev: SceneEvent }
  | { type: "settle" };

export const INITIAL_COMPANION: CompanionState = { base: "idle", mood: "idle", pulse: 0 };

/** How long a transient reaction holds before settling to the base mood (ms). */
export const REACTION_MS = 520;

function baseFor(phase: ActivityPhase["name"]): Mood {
  if (phase === "hinting" || phase === "diagnosing") return "think";
  if (phase === "celebrating" || phase === "advancing") return "cheer";
  return "idle";
}

export function reduceCompanion(s: CompanionState, sig: CompanionSignal): CompanionState {
  switch (sig.type) {
    case "phase": {
      const base = baseFor(sig.phase);
      return { ...s, base, mood: base };
    }
    case "scene": {
      // The lifecycle owns the big moods: no hand-reactions over a cheer.
      if (s.base === "cheer") return s;
      if (sig.ev.type === "pickup") return { ...s, mood: "watch" };
      const mood: Mood = sig.ev.snapId !== null ? "munch" : "shrug";
      return { ...s, mood, pulse: s.pulse + 1 };
    }
    case "settle":
      return s.mood === "watch" ? s : { ...s, mood: s.base };
  }
}

/** Is this mood a transient that should settle after {@link REACTION_MS}? */
export function isTransient(m: Mood): boolean {
  return m === "munch" || m === "shrug";
}
