/**
 * The jungle journey map's geometry, measured on the painted world map (concept art of 2026-10-17,
 * `public/sprites/jungle/map_<layout>.webp`): one unit is one pixel of the painting. Each place has a
 * STAGE, the spot painted for its guide to stand on (Beaker's wooden platform in the banana grove,
 * Rhythm's giant lily pad, Atlas's grassy ledge, Pixel's mossy rock by the seesaw). The trail is the
 * painted sandy path, sampled into short straight steps with their running length, so Newton walks
 * on the path itself; each place's stop is the point of the path nearest it.
 *
 * Two layouts: a wide painting for tablets and computers, and a tall one for phones.
 */

import type { PaintRect } from "../game/environment/LivingPainting";

export type { PaintRect };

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
  /** Which painting it is drawn on (`public/sprites/jungle/map_<art>.webp`). */
  art: "landscape" | "portrait";
  width: number;
  height: number;
  /**
   * How far the map's image file (`map_<art>_wide.webp`, `scripts/sprites/extend.py`) is painted past
   * this painting on each side, in painting pixels: real jungle, so the map can fill any screen shape.
   */
  artPad: { x: number; y: number };
  /** The control points the trail passes through, in order. */
  controls: Point[];
  /** For each region id, the index in `controls` of the path point nearest its place (where Newton waits). */
  stops: Record<string, number>;
  /** For each region id, where its guide's feet rest on the painted stage. */
  stages: Record<string, Point>;
  /** A guide's height as a share of the map's width (bigger on the phone map, which is narrower). */
  guideShare: number;
  /** Where the props stand. */
  props: {
    /** Where the locked-station notice sits (the open clearing in the middle of the map). */
    noticeY: number;
  };
}

export const LANDSCAPE: JourneyLayout = {
  name: "landscape",
  art: "landscape",
  artPad: { x: 576, y: 144 },
  width: 1664,
  height: 928,
  // the middle of the painted sandy path (measured on the wide map), from the bottom edge up to the foot of the cliffs
  controls: [
    { x: 650, y: 928 },
    { x: 700, y: 820 },
    { x: 745, y: 700 },
    { x: 770, y: 575 },
    { x: 830, y: 500 },
    { x: 875, y: 400 },
    { x: 860, y: 320 },
    { x: 905, y: 250 },
  ],
  stops: { number_meadow: 1, balance_bay: 3, fact_forest: 5, place_valley: 7 },
  stages: {
    number_meadow: { x: 380, y: 708 },
    fact_forest: { x: 440, y: 268 },
    place_valley: { x: 1150, y: 272 },
    balance_bay: { x: 1462, y: 684 },
  },
  guideShare: 0.1,
  props: {
    noticeY: 470,
  },
};

export const PORTRAIT: JourneyLayout = {
  name: "portrait",
  art: "portrait",
  artPad: { x: 176, y: 320 },
  width: 928,
  height: 1664,
  // the painted path, from the bottom edge through the grove, round the pond and up to the river
  controls: [
    { x: 470, y: 1664 },
    { x: 460, y: 1480 },
    { x: 470, y: 1120 },
    { x: 380, y: 1040 },
    { x: 220, y: 900 },
    { x: 170, y: 760 },
    { x: 330, y: 650 },
    { x: 560, y: 580 },
    { x: 650, y: 460 },
    { x: 610, y: 330 },
    { x: 560, y: 290 },
  ],
  stops: { number_meadow: 2, fact_forest: 4, place_valley: 8, balance_bay: 10 },
  stages: {
    number_meadow: { x: 465, y: 1372 },
    fact_forest: { x: 520, y: 842 },
    place_valley: { x: 390, y: 458 },
    balance_bay: { x: 860, y: 258 },
  },
  guideShare: 0.2,
  props: {
    noticeY: 1200,
  },
};


/**
 * Screen room kept clear for the title (top) and the buttons (bottom). The landscape title is a small
 * corner pill since 2026-10-31, so the top keeps 56 px instead of the 116 px the old centred plaque took.
 */
export const MAP_INSETS = {
  landscape: { top: 56, bottom: 84 }, // corner title pill above, one row of buttons below
  portrait: { top: 108, bottom: 140 }, // upright phone: title above, two-line buttons below
} as const;

/** The height of a station's card (subject and topic, then the place name) above its guide's head. */
export const BANNER_PX = 56;

/** Room the map gives its chrome: header above, buttons below, the banner over the highest guide. */
export interface MapFrame {
  top: number;
  bottom: number;
  banner: number;
}

/**
 * A sideways phone (about 375 px tall): the corner title (about 28 px), the one-row button bar and the
 * two-line topic cards (about 44 px) leave the map about 215 px of height instead of 179 with the
 * tablet frame.
 */
export const SHORT_FRAME: MapFrame = { top: 36, bottom: 72, banner: 52 }; // title, buttons, topic card

/**
 * The map fills the whole screen (Tyler, 2026-10-17: no blurred margins). The painting is scaled so
 * the box around every guide and its stage is as large as the screen allows between the insets, and
 * centred there. Around it the image file carries more painted jungle (`artPad`), and past that the
 * picture continues as its mirror image, so there is never an empty or blurred margin on any screen.
 */
export function mapPlacement(
  layout: JourneyLayout,
  viewW: number,
  viewH: number,
  frame: MapFrame = { ...MAP_INSETS[layout.name], banner: BANNER_PX },
): PaintRect {
  const guide = layout.guideShare * layout.width;
  const pts = Object.values(layout.stages);
  // Newton waits at the path stop nearest the chosen place; he stays clear of the buttons too.
  const stops = Object.values(layout.stops).map((i) => layout.controls[i]);
  const x0 = Math.min(...pts.map((p) => p.x)) - guide * 0.6;
  const x1 = Math.max(...pts.map((p) => p.x)) + guide * 0.6;
  const y0 = Math.min(...pts.map((p) => p.y)) - guide;
  const y1 = Math.max(...pts.map((p) => p.y + guide * 0.15), ...stops.map((p) => p.y + guide * 0.1));
  return fitBox({ x0, y0, x1, y1 }, layout.width, layout.height, viewW, viewH, frame);
}

/** A box on a painting, in painting pixels. */
export interface PaintBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Where a painting goes on screen so that `box` (the part of it that must show: every guide and its stage) is as
 * large as the screen allows between the frame's insets, and centred there. Inputs: the box, the painting's size in
 * pixels, the screen's size in CSS px and the frame. Returns the painting's rectangle in CSS px. Shared by the
 * Jungle's map (mapPlacement) and every other land's map (world/landMaps.ts).
 */
export function fitBox(box: PaintBox, paintW: number, paintH: number, viewW: number, viewH: number, frame: MapFrame): PaintRect {
  // The banner over the highest guide is a fixed height on screen, whatever the map's scale.
  const roomH = Math.max(1, viewH - frame.top - frame.bottom - frame.banner); // height left for the box
  const scale = Math.max(0.05, Math.min(viewW / (box.x1 - box.x0), roomH / (box.y1 - box.y0))); // the largest scale that fits both ways
  return {
    left: viewW / 2 - ((box.x0 + box.x1) / 2) * scale, // the box centred across
    top: frame.top + frame.banner + roomH / 2 - ((box.y0 + box.y1) / 2) * scale, // and centred in the room below the banner
    width: paintW * scale, // the whole painting at that scale
    height: paintH * scale,
  };
}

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
