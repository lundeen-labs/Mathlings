import { SM2_DEFAULTS } from "../core/constants";

const DAY = 86_400_000;

export interface FactState {
  factId: string;
  repetitions: number;
  intervalDays: number;
  ease: number;
  dueAt: number;
}

export function initFact(factId: string, now: number): FactState {
  return {
    factId,
    repetitions: 0,
    intervalDays: 0,
    ease: SM2_DEFAULTS.initialEase,
    dueAt: now,
  };
}

// grade is the SM-2 quality of recall, 0..5. Below 3 is a lapse.
export function reviewFact(state: FactState, grade: number, now: number): FactState {
  let { repetitions, intervalDays, ease } = state;

  if (grade < 3) {
    repetitions = 0;
    intervalDays = SM2_DEFAULTS.firstIntervalDays;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = SM2_DEFAULTS.firstIntervalDays;
    else if (repetitions === 2) intervalDays = SM2_DEFAULTS.secondIntervalDays;
    else intervalDays = Math.round(intervalDays * ease);

    ease = ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
    ease = Math.max(SM2_DEFAULTS.minEase, ease);
  }

  return { ...state, repetitions, intervalDays, ease, dueAt: now + intervalDays * DAY };
}

export function dueFacts(states: FactState[], now: number): FactState[] {
  return states.filter((s) => s.dueAt <= now);
}
