/**
 * The fixed step and the ballistic maths every flight in the game shares.
 *
 * The world advances in fixed steps of 1/120 s with semi-implicit (symplectic) Euler:
 *   v[k] = v[k-1] + a·dt,   p[k] = p[k-1] + v[k]·dt.
 * Under constant gravity g that integrator has a closed form after N steps:
 *   y[N] = y0 + N·dt·vy0 + g·dt²·N(N+1)/2,     x[N] = x0 + N·dt·vx0.
 * {@link launchVelocity} inverts it, so a flight launched with that velocity lands on its
 * target at EXACTLY step N, not "near it, then snapped". That is what makes a drop land
 * exactly on its slot, a frog hop land exactly on its tick, and every trajectory the same
 * no matter how the frames that display it are sliced.
 */

/** Physics steps per second. */
export const STEP_HZ = 120;
/** One step, in seconds. */
export const DT = 1 / STEP_HZ;
/** One step, in milliseconds. */
export const STEP_MS = 1000 / STEP_HZ;
/** Downward acceleration on the board, scene px / s². Screen y grows downward. */
export const GRAVITY = 2600;

export interface Vec {
  x: number;
  y: number;
}

/**
 * The launch velocity that carries a body from `from` to `to` in exactly `steps` fixed
 * steps under gravity `g` with the integrator above (scene px / s).
 */
export function launchVelocity(from: Vec, to: Vec, steps: number, g = GRAVITY): Vec {
  const n = Math.max(1, Math.round(steps));
  const t = n * DT;
  return {
    x: (to.x - from.x) / t,
    y: (to.y - from.y - (g * DT * DT * n * (n + 1)) / 2) / t,
  };
}

/** Highest point (smallest y) the integrator reaches on a flight launched with `v` from `from`. */
export function apexY(from: Vec, v: Vec, steps: number, g = GRAVITY): number {
  // y[k] = y0 + k·dt·vy + g·dt²·k(k+1)/2 is a parabola in k; its minimum is near
  // k* = -vy/(g·dt) - 1/2. Check the integer steps either side of it (and the ends).
  const n = Math.max(1, Math.round(steps));
  const yAt = (k: number) => from.y + k * DT * v.y + (g * DT * DT * k * (k + 1)) / 2;
  const kStar = -v.y / (g * DT) - 0.5;
  let best = Math.min(yAt(0), yAt(n));
  for (const k of [Math.floor(kStar), Math.ceil(kStar)]) {
    if (k > 0 && k < n) best = Math.min(best, yAt(k));
  }
  return best;
}

/**
 * Downward speed (scene px / s) at the moment a flight of `steps` steps over a height
 * change `dy` (target y minus start y) lands: v[N] = dy/(N·dt) + g·dt·(N−1)/2. A drop must
 * land moving DOWN, so it falls into its slot instead of rising into it.
 */
export function arrivalSpeed(dy: number, steps: number, g = GRAVITY): number {
  const n = Math.max(1, Math.round(steps));
  return dy / (n * DT) + (g * DT * (n - 1)) / 2;
}

/**
 * Steps for a drop flight over a distance (scene px): a short plop for a piece released
 * right over its slot, longer for a tap-to-place across the board. 0.22 s to 0.55 s.
 */
export function dropSteps(distance: number): number {
  return Math.min(66, Math.max(26, Math.round((0.22 + distance / 2000) * STEP_HZ)));
}

/**
 * Steps for ONE frog hop on a path of `hops` hops: a lazy 0.28 s hop for a short trip,
 * quicker hops for a long one so ten hops never drag (never under 0.17 s a hop).
 */
export function hopSteps(hops: number): number {
  return Math.min(34, Math.max(20, Math.round(34 - 1.4 * (hops - 1))));
}

/** Steps a flight that rises `height` px and falls back takes (a jump in place). */
export function jumpSteps(height: number, g = GRAVITY): number {
  return Math.max(8, Math.round(2 * Math.sqrt((2 * height) / g) * STEP_HZ));
}
