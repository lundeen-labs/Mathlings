/**
 * The level 3 celebration's confetti (spec: "Big celebration (3.5 seconds) with confetti effects"):
 * pieces thrown up and out against air drag, then fluttering down. Pure arithmetic on a fixed launch
 * table, so the same time always gives the same picture. Coordinates are on the character's 200 by
 * 200 board.
 */

export const CONFETTI_COUNT = 26;
const ORIGIN = { x: 100, y: 70 };
const DRAG = 0.003;
const FALL = 0.045;
/** The still picture shown under reduced motion: the burst as it looks this far in. */
export const CONFETTI_STILL_MS = 760;

export interface Piece {
  x: number;
  y: number;
  r: number;
  o: number;
}

function launch(i: number) {
  const golden = 2.399963229728653; // the golden angle, so pieces never bunch up
  const spread = (((i * golden) % (2 * Math.PI)) / (2 * Math.PI) - 0.5) * 2.6;
  const angle = -Math.PI / 2 + spread;
  const speed = 0.16 + ((i * 7) % 11) * 0.018;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin: ((i % 5) - 2) * 0.5 };
}

export function confettiAt(t: number, duration: number): Piece[] {
  const pieces: Piece[] = [];
  const fadeFrom = duration * 0.7;
  const thrown = (1 - Math.exp(-DRAG * t)) / DRAG;
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const { vx, vy, spin } = launch(i);
    pieces.push({
      x: ORIGIN.x + vx * thrown + 4 * Math.sin(t * 0.006 + i),
      y: ORIGIN.y + (vy - FALL) * thrown + FALL * t,
      r: spin * t,
      o: t < 60 ? t / 60 : t > fadeFrom ? Math.max(0, 1 - (t - fadeFrom) / (duration - fadeFrom)) : 1,
    });
  }
  return pieces;
}

export function starPath(cx: number, cy: number, r: number, inner = 0.45): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 === 0 ? r : r * inner;
    const a = (Math.PI / 5) * k - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}
