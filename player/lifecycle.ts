import { WORKED_EXAMPLE_THRESHOLD } from "../core/constants";
import type { HintStep } from "../core/types";
import type { Grade } from "./kernel";

// Re-exported so existing importers (`player/hints`, `content/hintLibrary`) keep
// resolving `HintStep` through the lifecycle; the canonical type lives in core/.
export type { HintStep };

/**
 * The activity lifecycle state machine — a pure, framework-free reducer so it
 * can be exhaustively unit-tested with no React/timers/audio.
 *
 * Why this exists: today `ActivityPlayer` calls `onComplete` synchronously on a
 * correct answer, so the next activity swaps in the same React tick and no
 * feedback beat / hint / diagnosis ever gets a chance to render — the
 * "flashcard feel". This reducer inserts an explicit phase between "correct" and
 * "advance" (`celebrating` -> `advancing`) and a structured hint ladder between a
 * miss and the retry, so the caller (a future hook) can pace those beats.
 *
 * Grading is done by the CALLER, not here: `COMMIT` carries an already-computed
 * `Grade`. `firstTry` is derived from the running `missCount` (a child who
 * answers correctly with zero prior misses is first-try, including the
 * pure-help-no-miss case where they only asked for a hint).
 *
 * Design choice — diagnosing/hinting: rather than emit a transient `diagnosing`
 * phase and require a second event to reach `hinting`, a wrong `COMMIT`
 * transitions `awaitingAttempt`/`hinting` DIRECTLY to `hinting`, computing the
 * ladder step from the incremented miss count and threading the grade's
 * `misconceptionTag` through. `diagnosing` is retained in the phase union purely
 * as an optional render state the caller may project from that tag — the reducer
 * never produces it, keeping the machine minimal and total.
 */

export type ActivityPhase =
  | { name: "presenting" }
  | { name: "awaitingAttempt"; missCount: number }
  | { name: "diagnosing"; misconceptionTag?: string; missCount: number }
  | { name: "hinting"; step: HintStep; misconceptionTag?: string; missCount: number }
  | { name: "celebrating"; grade: Grade; firstTry: boolean }
  | { name: "advancing"; grade: Grade; firstTry: boolean };

export type ActivityEvent =
  | { type: "PROMPT_DONE" }
  | { type: "COMMIT"; grade: Grade } // grade computed by caller; firstTry derived from missCount
  | { type: "HINT_REQUESTED" }
  | { type: "BEAT_DONE" }
  | { type: "RETRY" };

export function initialPhase(): ActivityPhase {
  return { name: "presenting" };
}

/**
 * The rung a hint ladder may start on. The worked example is never a start: it gives the answer away,
 * so it stays behind WORKED_EXAMPLE_THRESHOLD misses whatever the start.
 */
export type HintStart = Exclude<HintStep, "worked">;

/** The three lighter rungs, in climbing order. */
const LIGHT_RUNGS: readonly HintStart[] = ["nudge", "strategy", "narrowed"];

/**
 * Hint-ladder policy. HARD INVARIANT (spec §8): the first miss never auto-solves
 * — `ladderStep(1, start) !== "worked"` for every start. The ladder climbs one rung per
 * miss from `start` and holds at "narrowed"; only a miss count of
 * WORKED_EXAMPLE_THRESHOLD (4) or more reaches "worked".
 *
 * From the default start ("nudge"): <=1 nudge, 2 strategy, 3 narrowed, >=4 worked, so a child
 * always sees three lighter scaffolds before a fully worked example. From "strategy" (the
 * on-ramp of an area whose skills are not ready yet, where the nudge would only restate the
 * task): <=1 strategy, 2 and 3 narrowed, >=4 worked.
 */
export function ladderStep(missCount: number, start: HintStart = "nudge"): HintStep {
  if (missCount >= WORKED_EXAMPLE_THRESHOLD) return "worked";
  const climbed = LIGHT_RUNGS.indexOf(start) + Math.max(0, missCount - 1);
  return LIGHT_RUNGS[Math.min(climbed, LIGHT_RUNGS.length - 1)];
}

function commit(missCount: number, grade: Grade, start: HintStart): ActivityPhase {
  if (grade.correct) {
    return { name: "celebrating", grade, firstTry: missCount === 0 };
  }
  const nextMiss = missCount + 1;
  const phase: ActivityPhase = {
    name: "hinting",
    step: ladderStep(nextMiss, start),
    missCount: nextMiss,
  };
  if (grade.misconceptionTag !== undefined) phase.misconceptionTag = grade.misconceptionTag;
  return phase;
}

/**
 * One transition. `start` is where this item's hint ladder starts (fixed for the item); the default
 * is the full ladder from "nudge".
 */
export function reduceActivity(phase: ActivityPhase, ev: ActivityEvent, start: HintStart = "nudge"): ActivityPhase {
  switch (phase.name) {
    case "presenting":
      return ev.type === "PROMPT_DONE" ? { name: "awaitingAttempt", missCount: 0 } : phase;

    case "awaitingAttempt":
      switch (ev.type) {
        case "COMMIT":
          return commit(phase.missCount, ev.grade, start);
        case "HINT_REQUESTED":
          return { name: "hinting", step: ladderStep(phase.missCount, start), missCount: phase.missCount };
        default:
          return phase;
      }

    case "hinting":
      switch (ev.type) {
        case "COMMIT":
          return commit(phase.missCount, ev.grade, start);
        case "RETRY":
          return { name: "awaitingAttempt", missCount: phase.missCount };
        default:
          return phase;
      }

    case "celebrating":
      return ev.type === "BEAT_DONE"
        ? { name: "advancing", grade: phase.grade, firstTry: phase.firstTry }
        : phase;

    case "diagnosing":
    case "advancing":
      return phase;

    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}
