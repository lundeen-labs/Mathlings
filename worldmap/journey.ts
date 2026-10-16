/**
 * The jungle journey map's geometry: one winding trail through the four stations, as a smooth
 * curve sampled into short straight steps with their running length. The trail drawn on screen and
 * the trail Newton walks are the same list of points, so he never steps off the path.
 *
 * Two layouts: a landscape scene (1000 by 600 units) for tablets and computers, and a tall one
 * (600 by 2100, scrolled) for phones held upright.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Trail {
  /** The sampled points, start to end. */
  points: Point[];
  /** Running length at each point. */
  lengths: number[];
  total: number;
  /** The SVG path through every point. */
  d: string;
}

export interface JourneyLayout {
  name: "landscape" | "portrait";
  width: number;
  height: number;
  /** The control points the trail passes through, in order. */
  controls: Point[];
  /** For each region id, the index in `controls` where its station stands on the trail. */
  stops: Record<string, number>;
  /** Scene units between a station's trail stop and the bottom of its sign. */
  signLift: number;
  /** Where the props stand. */
  props: {
    barkTree: Point & { scale: number };
    vineLab: Point & { scale: number };
    pond: Point & { rx: number };
    bamboo: Point & { scale: number };
    river: { d: string };
  };
}

export const LANDSCAPE: JourneyLayout = {
  name: "landscape",
  width: 1000,
  height: 600,
  controls: [
    { x: 24, y: 572 },
    { x: 190, y: 528 },
    { x: 292, y: 448 },
    { x: 392, y: 366 },
    { x: 503, y: 326 },
    { x: 612, y: 366 },
    { x: 716, y: 448 },
    { x: 826, y: 528 },
    { x: 985, y: 566 },
  ],
  stops: { number_meadow: 1, fact_forest: 3, place_valley: 5, balance_bay: 7 },
  // Room under each sign for Newton: he is 84 px tall, which is 95 scene units on a 1280 by 800
  // screen and 92 on an iPad held sideways, so his cap stays clear of the sign at his station.
  signLift: 104,
  props: {
    barkTree: { x: 40, y: 560, scale: 0.52 },
    vineLab: { x: 126, y: 14, scale: 0.6 },
    pond: { x: 505, y: 470, rx: 120 },
    bamboo: { x: 742, y: 300, scale: 0.55 },
    river: { d: "M 1000,0 C 940,120 990,260 930,360 C 880,450 960,520 920,600 L 1000,600 Z" },
  },
};

export const PORTRAIT: JourneyLayout = {
  name: "portrait",
  width: 600,
  height: 2100,
  controls: [
    { x: 300, y: 2088 },
    { x: 165, y: 1990 },
    { x: 300, y: 1770 },
    { x: 435, y: 1530 },
    { x: 300, y: 1310 },
    { x: 165, y: 1070 },
    { x: 300, y: 850 },
    { x: 435, y: 610 },
    { x: 560, y: 450 },
  ],
  stops: { number_meadow: 1, fact_forest: 3, place_valley: 5, balance_bay: 7 },
  signLift: 150,
  props: {
    barkTree: { x: 520, y: 2090, scale: 0.5 },
    vineLab: { x: 140, y: 24, scale: 0.55 },
    pond: { x: 450, y: 1860, rx: 100 },
    bamboo: { x: 90, y: 520, scale: 0.5 },
    river: { d: "M 600,0 C 560,150 600,300 570,450 C 550,560 600,620 600,700 Z" },
  },
};

/** Catmull-Rom between p1 and p2 (p0 and p3 are the neighbours), at t in [0, 1]. */
function catmull(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A smooth trail through `controls`, `samples` steps per span. It passes exactly through every control. */
export function buildTrail(controls: readonly Point[], samples = 24): Trail {
  const points: Point[] = [];
  const n = controls.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = controls[Math.max(0, i - 1)];
    const p1 = controls[i];
    const p2 = controls[i + 1];
    const p3 = controls[Math.min(n - 1, i + 2)];
    for (let s = 0; s < samples; s++) points.push(catmull(p0, p1, p2, p3, s / samples));
  }
  points.push({ ...controls[n - 1] });
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"} ${r1(p.x)},${r1(p.y)}`).join(" ");
  return { points, lengths, total: lengths[lengths.length - 1], d };
}

/** How far along the trail control point `index` is (the trail passes through it exactly). */
export function lengthAtControl(trail: Trail, index: number, samples = 24): number {
  return trail.lengths[Math.min(trail.lengths.length - 1, index * samples)];
}

/** The point `s` units along the trail (clamped to its ends), and which way the trail heads there. */
export function pointAt(trail: Trail, s: number): Point & { heading: number } {
  const { points, lengths, total } = trail;
  const at = Math.max(0, Math.min(total, s));
  let lo = 0;
  let hi = lengths.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (lengths[mid] <= at) lo = mid;
    else hi = mid;
  }
  const span = lengths[hi] - lengths[lo] || 1;
  const t = (at - lengths[lo]) / span;
  const a = points[lo];
  const b = points[hi];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, heading: Math.sign(b.x - a.x) || 1 };
}

/** Walking pace and gait: Newton covers this many scene units a second, one hop per stride. */
export const WALK = { speed: 340, stride: 64, hop: 15 } as const;

/**
 * Where Newton is after `elapsed` ms of a walk from `from` to `to` along the trail: his place, the
 * height of his hop (0 on the ground) and the squash of his landing. Pure, so the gait is testable.
 */
export function walkFrame(
  trail: Trail,
  from: number,
  to: number,
  elapsed: number,
): { s: number; done: boolean; lift: number; squash: number; facing: number } {
  const distance = Math.abs(to - from);
  const travelled = Math.min(distance, (WALK.speed * Math.max(0, elapsed)) / 1000);
  const dir = to >= from ? 1 : -1;
  const s = from + dir * travelled;
  const done = travelled >= distance;
  const frac = (travelled / WALK.stride) % 1;
  const lift = done ? 0 : Math.sin(Math.PI * frac) * WALK.hop;
  // A short squash as each hop lands and takes off again.
  const squash = done ? 0 : Math.max(0, 1 - Math.min(frac, 1 - frac) * 8) * 0.1;
  const heading = pointAt(trail, s).heading;
  return { s, done, lift, squash, facing: dir * heading };
}
