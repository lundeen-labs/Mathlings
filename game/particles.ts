/**
 * A tiny, deterministic particle system — the "pop" when a piece lands and the
 * burst when an answer is right. Pure data + a pure `step`, so it is unit-tested
 * without a canvas and replays identically (no Math.random: a seeded LCG drives
 * the spread). The stage draws the live particles on an `aria-hidden` 2D canvas;
 * under reduced motion or calm mode the stage never emits, so nothing moves.
 */

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Remaining life (ms). */
  life: number;
  /** Total life (ms) — `life / maxLife` is the fade. */
  maxLife: number;
  size: number;
  color: string;
  shape: "dot" | "star";
}

export interface Emitter {
  particles: Particle[];
  /** LCG state — deterministic spread. */
  seed: number;
}

/** Okabe-Ito accents (deuteranopia-safe) used for confetti; never red/green as meaning. */
export const CONFETTI = ["#E69F00", "#56B4E9", "#F0E442", "#0072B2", "#CC79A7", "#009E73"];

/** Downward acceleration (scene px / s²). */
const GRAVITY = 900;
/** Hard cap so a burst-happy child can never tank frame rate. */
export const MAX_PARTICLES = 240;

export function createEmitter(seed = 1): Emitter {
  return { particles: [], seed: seed >>> 0 || 1 };
}

/** Next pseudo-random number in [0, 1). */
function rand(e: Emitter): number {
  e.seed = (Math.imul(e.seed, 1664525) + 1013904223) >>> 0;
  return e.seed / 4294967296;
}

export interface BurstOpts {
  count: number;
  /** Initial speed range (scene px / s). */
  speed: [number, number];
  life: [number, number];
  size: [number, number];
  colors: readonly string[];
  shape?: Particle["shape"];
  /** Launch cone: centre angle (radians, 0 = right, -π/2 = up) and spread. */
  angle?: number;
  spread?: number;
}

/** A small puff for a piece landing in its slot. */
export const LAND_PUFF: BurstOpts = {
  count: 10,
  speed: [120, 260],
  life: [260, 480],
  size: [3, 6],
  colors: ["#F0E442", "#56B4E9", "#FFFFFF"],
  angle: -Math.PI / 2,
  spread: Math.PI * 2,
};

/** The big celebration — stars thrown up and falling back like confetti. */
export const CELEBRATION: BurstOpts = {
  count: 70,
  speed: [380, 760],
  life: [900, 1500],
  size: [5, 10],
  colors: CONFETTI,
  shape: "star",
  angle: -Math.PI / 2,
  spread: Math.PI * 0.9,
};

/** Add `opts.count` particles at (x, y). Respects {@link MAX_PARTICLES}. */
export function burst(e: Emitter, x: number, y: number, opts: BurstOpts): void {
  const room = MAX_PARTICLES - e.particles.length;
  const n = Math.max(0, Math.min(opts.count, room));
  const centre = opts.angle ?? -Math.PI / 2;
  const spread = opts.spread ?? Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = centre + (rand(e) - 0.5) * spread;
    const sp = opts.speed[0] + rand(e) * (opts.speed[1] - opts.speed[0]);
    const life = opts.life[0] + rand(e) * (opts.life[1] - opts.life[0]);
    e.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life,
      maxLife: life,
      size: opts.size[0] + rand(e) * (opts.size[1] - opts.size[0]),
      color: opts.colors[Math.floor(rand(e) * opts.colors.length) % opts.colors.length],
      shape: opts.shape ?? "dot",
    });
  }
}

/** Advance every particle by `dtMs`; dead ones are dropped. Returns live count. */
export function stepEmitter(e: Emitter, dtMs: number): number {
  const dt = Math.min(dtMs, 50) / 1000; // clamp: a backgrounded tab must not teleport
  const next: Particle[] = [];
  for (const p of e.particles) {
    const life = p.life - dtMs;
    if (life <= 0) continue;
    const vy = p.vy + GRAVITY * dt;
    next.push({ ...p, life, vx: p.vx * 0.99, vy, x: p.x + p.vx * dt, y: p.y + vy * dt });
  }
  e.particles = next;
  return next.length;
}

/** Draw the live particles onto a 2D context (scene px; caller handles scale). */
export function drawParticles(ctx: CanvasRenderingContext2D, e: Emitter): void {
  for (const p of e.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.shape === "star") {
      const r = p.size;
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? r : r * 0.45;
        const a = (Math.PI / 5) * k - Math.PI / 2;
        const px = p.x + Math.cos(a) * rr;
        const py = p.y + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
