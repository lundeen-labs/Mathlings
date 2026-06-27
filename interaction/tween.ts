/**
 * Spring / juice with the SINGLE motion gate. Every animation is a tiny
 * descriptor the rAF loop advances by calling `step(dtMs)` until `done`. The
 * hard invariant (accessibility-first, spec non-negotiable): when
 * `cfg.reducedMotion` is set, an animation is "done" after a single `step` (or
 * immediately) AND leaves the world in the exact final state — so layout and
 * correctness are identical with or without motion. `successBurst` under
 * `cfg.calm` is immediately done (no particle storm in calm mode).
 *
 * Springs are critically damped by default (no overshoot, no oscillation) so a
 * snapped counter settles cleanly rather than wobbling.
 */

export interface Spring {
  value: number;
  target: number;
  velocity: number;
  stiffness: number;
  damping: number;
}

const SPRING_DEFAULTS = { stiffness: 170, damping: 26 } as const;

export function makeSpring(
  value: number,
  opts: Partial<Pick<Spring, "stiffness" | "damping">> = {},
): Spring {
  return {
    value,
    target: value,
    velocity: 0,
    stiffness: opts.stiffness ?? SPRING_DEFAULTS.stiffness,
    damping: opts.damping ?? SPRING_DEFAULTS.damping,
  };
}

/** Semi-implicit Euler integration of a damped spring; returns a new Spring. */
export function stepSpring(s: Spring, dtMs: number): Spring {
  const dt = dtMs / 1000;
  const force = -s.stiffness * (s.value - s.target) - s.damping * s.velocity;
  const velocity = s.velocity + force * dt;
  const value = s.value + velocity * dt;
  return { ...s, value, velocity };
}

export interface JuiceConfig {
  reducedMotion: boolean;
  calm?: boolean;
}

export interface Animation {
  done: boolean;
  step(dtMs: number): void;
}

const SETTLE_EPS = 0.05;

function near(a: number, b: number): boolean {
  return Math.abs(a - b) < SETTLE_EPS;
}

/** Spring a 2D entity's position to a target. reducedMotion → snap there, done. */
export function snapTo(
  entity: { pos: { x: number; y: number } },
  target: { x: number; y: number },
  cfg: JuiceConfig,
): Animation {
  if (cfg.reducedMotion) {
    return {
      done: false,
      step() {
        entity.pos.x = target.x;
        entity.pos.y = target.y;
        this.done = true;
      },
    };
  }
  let sx = makeSpring(entity.pos.x);
  let sy = makeSpring(entity.pos.y);
  sx.target = target.x;
  sy.target = target.y;
  return {
    done: false,
    step(dtMs: number) {
      sx = stepSpring(sx, dtMs);
      sy = stepSpring(sy, dtMs);
      entity.pos.x = sx.value;
      entity.pos.y = sy.value;
      if (
        near(sx.value, target.x) &&
        near(sy.value, target.y) &&
        Math.abs(sx.velocity) < SETTLE_EPS &&
        Math.abs(sy.velocity) < SETTLE_EPS
      ) {
        entity.pos.x = target.x;
        entity.pos.y = target.y;
        this.done = true;
      }
    },
  };
}

/**
 * A little arc that rises to `peak` and returns to the start (a celebratory
 * hop). The entity ends exactly where it began. reducedMotion → no hop, done,
 * entity untouched.
 */
export function hop(
  entity: { pos: { x: number; y: number } },
  peak: number,
  cfg: JuiceConfig,
): Animation {
  if (cfg.reducedMotion) {
    return {
      done: false,
      step() {
        this.done = true; // entity left at start
      },
    };
  }
  const startY = entity.pos.y;
  let t = 0;
  const durationMs = 360;
  return {
    done: false,
    step(dtMs: number) {
      t += dtMs;
      const u = Math.min(t / durationMs, 1);
      // parabolic arc: 0 at u=0 and u=1, max -peak at u=0.5 (up is negative y)
      entity.pos.y = startY - peak * 4 * u * (1 - u);
      if (u >= 1) {
        entity.pos.y = startY;
        this.done = true;
      }
    },
  };
}

/** Ease an angle setter to a target. reducedMotion → set target, done. */
export function tilt(setAngle: (a: number) => void, target: number, cfg: JuiceConfig): Animation {
  if (cfg.reducedMotion) {
    return {
      done: false,
      step() {
        setAngle(target);
        this.done = true;
      },
    };
  }
  let spring = makeSpring(0);
  spring.target = target;
  return {
    done: false,
    step(dtMs: number) {
      spring = stepSpring(spring, dtMs);
      setAngle(spring.value);
      if (near(spring.value, target) && Math.abs(spring.velocity) < SETTLE_EPS) {
        setAngle(target);
        this.done = true;
      }
    },
  };
}

/**
 * A success particle burst at a point. Calm mode (or reducedMotion) → no
 * particles, immediately done. Full motion → a short fixed-duration flourish.
 */
export function successBurst(
  _at: { x: number; y: number },
  cfg: JuiceConfig,
): Animation {
  if (cfg.calm || cfg.reducedMotion) {
    return { done: true, step() {} };
  }
  let t = 0;
  const durationMs = 600;
  return {
    done: false,
    step(dtMs: number) {
      t += dtMs;
      if (t >= durationMs) this.done = true;
    },
  };
}
