/**
 * Pure 2D scene-space geometry — the shared vocabulary for the interaction
 * kernel. No React, no Pixi: these are referentially-transparent helpers the
 * pointer state machine and gesture arena (and later the axis-constrained
 * number-line drag) build on. All coordinates are scene-space; the rendering
 * backend is responsible for mapping client → scene before anything here runs.
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** Axis-aligned rectangle. `x`/`y` are the top-left corner. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const dist = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);

export const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/** Inclusive of the boundary — a point on an edge counts as inside. */
export const pointInRect = (p: Vec2, r: Rect): boolean =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Inclusive of the boundary — a point exactly `r` away counts as inside. */
export const pointInCircle = (p: Vec2, c: Vec2, r: number): boolean => dist(p, c) <= r;

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });

export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });

export const scale = (v: Vec2, k: number): Vec2 => ({ x: v.x * k, y: v.y * k });

export const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/**
 * The point on segment [from, to] closest to `p` — the perpendicular projection
 * clamped to the segment's endpoints. Needed for axis-constrained dragging of the
 * number-line marker (snap a free pointer onto the track). A zero-length segment
 * degenerates to its single endpoint.
 */
export const closestPointOnSegment = (p: Vec2, from: Vec2, to: Vec2): Vec2 => {
  const seg = sub(to, from);
  const lenSq = seg.x * seg.x + seg.y * seg.y;
  if (lenSq === 0) return { x: from.x, y: from.y };
  const t = clamp(((p.x - from.x) * seg.x + (p.y - from.y) * seg.y) / lenSq, 0, 1);
  return add(from, scale(seg, t));
};
