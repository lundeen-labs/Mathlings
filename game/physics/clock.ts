/**
 * Frame time → fixed steps. The display calls {@link advanceTo} with whatever its frame
 * clock says; the clock takes exactly as many 1/120 s steps as fit between its start and
 * that time, carrying the remainder (the accumulator) to the next frame. Step k always
 * happens at time k/120 s, however the frames that show it are sliced, so 30, 60 and
 * 144 frames a second produce the identical trajectory.
 *
 * Inputs (a pick-up, a drop, a pointer move) are applied after the clock has been
 * advanced to the input's own time ({@link at}), so they land between the same two steps
 * whatever the frame rate.
 *
 * A long stall (a background tab) does not replay minutes of steps: past
 * {@link MAX_CATCH_UP_STEPS} the world jumps to its end state and the clock moves on.
 */

import { STEP_HZ } from "./ballistic";
import { finishAll, stepWorld, type World } from "./world";

/** Half a second of steps per frame at most; beyond that, skip to the end state. */
export const MAX_CATCH_UP_STEPS = STEP_HZ / 2;

export interface Clock {
  /** Frame-clock time (ms) of step 0. */
  origin: number;
  world: World;
}

export function createClock(world: World, originMs: number): Clock {
  return { origin: originMs, world };
}

/** Whole steps that fit between the clock's origin and `timeMs`. */
export function stepsAt(clock: Clock, timeMs: number): number {
  // The epsilon keeps a frame time computed as k·(1000/120) from landing a hair short.
  return Math.max(0, Math.floor(((timeMs - clock.origin) * STEP_HZ) / 1000 + 1e-7));
}

/**
 * Advance the world to `timeMs`. Returns how many steps were taken. `onStep` (tests and
 * recordings) is called after every step.
 */
export function advanceTo(clock: Clock, timeMs: number, onStep?: (world: World) => void): number {
  const target = stepsAt(clock, timeMs);
  const w = clock.world;
  let taken = 0;
  if (target - w.steps > MAX_CATCH_UP_STEPS) {
    finishAll(w);
    w.steps = target;
    return 0;
  }
  while (w.steps < target) {
    stepWorld(w);
    taken++;
    onStep?.(w);
  }
  return taken;
}

/** Bring the world up to `timeMs`, then apply an input there. */
export function at(clock: Clock, timeMs: number, input: () => void): void {
  advanceTo(clock, timeMs);
  input();
}
