/**
 * The keyframe clip engine behind every jungle character.
 *
 * A rig is a set of named SVG parts (body, head, trunk, tail, wings...). A clip holds, for some of
 * those parts, keyframe tracks on six channels: `x` and `y` (offset in rig units), `r` (rotation in
 * degrees), `sx` and `sy` (scale) and `o` (opacity). Sampling a clip at time t gives a pose: one
 * transform per part. Everything here is pure arithmetic on numbers, so a clip sampled at the same
 * time always gives the same pose (no randomness, no wall clock).
 *
 * The player on top of the clips is a fixed-step machine: elapsed time is cut into whole 1/60 s
 * steps before sampling, so the frames a child sees depend only on the clock's readings, never on
 * how often the browser happened to paint.
 */

export type Channel = "x" | "y" | "r" | "sx" | "sy" | "o";

export type Ease = "linear" | "in" | "out" | "inOut" | "back" | "elastic" | "bounce";

/** A keyframe: time in ms from the clip's start, the value, and the easing used to arrive here. */
export type Key = readonly [t: number, v: number, ease?: Ease];

export type Track = readonly Key[];

export type PartTracks = Partial<Record<Channel, Track>>;

/** The eye and mouth expression a rig draws. Changes a few times per clip, never per frame. */
export type Eyes = "open" | "wide" | "happy" | "closed" | "look";
export type Mouth = "smile" | "grin" | "open" | "o" | "soft" | "flat" | "talk";

export interface Face {
  eyes: Eyes;
  mouth: Mouth;
}

export interface FaceKey {
  at: number;
  face: Face;
}

export interface Clip {
  /** Length in ms. A looping clip wraps at this length. */
  duration: number;
  loop?: boolean;
  parts: Readonly<Record<string, PartTracks>>;
  /** The expression over time; the last key at or before t wins. */
  faces?: readonly FaceKey[];
  /** The moment shown as a still pose under reduced motion or calm mode (default: 40% in). */
  pose?: number;
  /** Throw a confetti burst from the character (the level 3 celebration). */
  confetti?: boolean;
}

export interface PartPose {
  x: number;
  y: number;
  r: number;
  sx: number;
  sy: number;
  o: number;
}

export type Pose = Record<string, PartPose>;

export const STEP_MS = 1000 / 60;

const DEFAULTS: PartPose = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 };

export function restPose(): PartPose {
  return { ...DEFAULTS };
}

/** Easing curves on u in [0, 1]. `back`, `elastic` and `bounce` give the bouncy feel ages 3-5 prefer. */
export function ease(kind: Ease | undefined, u: number): number {
  const t = Math.min(1, Math.max(0, u));
  switch (kind) {
    case "in":
      return t * t;
    case "out":
      return 1 - (1 - t) * (1 - t);
    case "inOut":
      return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    case "back": {
      const c = 1.70158;
      const s = t - 1;
      return 1 + (c + 1) * s * s * s + c * s * s;
    }
    case "elastic":
      if (t === 0 || t === 1) return t;
      return 2 ** (-10 * t) * Math.sin(((t * 10 - 0.75) * 2 * Math.PI) / 3) + 1;
    case "bounce": {
      const n = 7.5625;
      const d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) {
        const s = t - 1.5 / d;
        return n * s * s + 0.75;
      }
      if (t < 2.5 / d) {
        const s = t - 2.25 / d;
        return n * s * s + 0.9375;
      }
      const s = t - 2.625 / d;
      return n * s * s + 0.984375;
    }
    default:
      return t;
  }
}

/** Value of one track at time t (ms). Before the first key holds the first value, after the last the last. */
export function sampleTrack(track: Track, t: number): number {
  const first = track[0];
  if (first === undefined) return 0;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < track.length; i++) {
    const b = track[i] as Key;
    if (t <= b[0]) {
      const a = track[i - 1] as Key;
      const span = b[0] - a[0];
      const u = span <= 0 ? 1 : (t - a[0]) / span;
      return a[1] + (b[1] - a[1]) * ease(b[2], u);
    }
  }
  return (track[track.length - 1] as Key)[1];
}

/** Clip-local time: wraps a looping clip, clamps a one-shot one. */
export function clipTime(clip: Clip, t: number): number {
  if (clip.loop) return ((t % clip.duration) + clip.duration) % clip.duration;
  return Math.min(Math.max(t, 0), clip.duration);
}

/** Per-part resting values that differ from the defaults (a hidden prop rests at o = 0). */
export type BasePose = Readonly<Record<string, Partial<PartPose>>>;

function restFor(part: string, base: BasePose | undefined): PartPose {
  const b = base?.[part];
  return b ? { ...DEFAULTS, ...b } : restPose();
}

/** The full pose at time t: every part in `base` at rest, then every animated channel sampled. */
export function sampleClip(clip: Clip, t: number, base?: BasePose): Pose {
  const local = clipTime(clip, t);
  const pose: Pose = {};
  if (base) for (const part of Object.keys(base)) pose[part] = restFor(part, base);
  for (const [part, tracks] of Object.entries(clip.parts)) {
    const p = restFor(part, base);
    for (const channel of Object.keys(tracks) as Channel[]) {
      const track = tracks[channel];
      if (track) p[channel] = sampleTrack(track, local);
    }
    pose[part] = p;
  }
  return pose;
}

/**
 * Layer an overlay clip (an idle gesture) on top of `pose` at time t: offsets and rotations add,
 * scales multiply, and an opacity the overlay animates replaces the one below (so a gesture can
 * show a hidden prop). This is how a gesture rides on the breathing loop without either knowing
 * the other.
 */
export function layer(pose: Pose, over: Clip, t: number): Pose {
  const local = clipTime(over, t);
  const out: Pose = { ...pose };
  for (const [part, tracks] of Object.entries(over.parts)) {
    const b = { ...(out[part] ?? restPose()) };
    for (const channel of Object.keys(tracks) as Channel[]) {
      const track = tracks[channel];
      if (!track) continue;
      const v = sampleTrack(track, local);
      if (channel === "sx" || channel === "sy") b[channel] *= v;
      else if (channel === "o") b.o = v;
      else b[channel] += v;
    }
    out[part] = b;
  }
  return out;
}

export function faceAt(clip: Clip, t: number, fallback: Face): Face {
  const local = clipTime(clip, t);
  let face = fallback;
  for (const key of clip.faces ?? []) {
    if (key.at <= local) face = key.face;
  }
  return face;
}

/** Quantise elapsed ms to whole fixed steps, so sampling never depends on paint timing. */
export function quantise(elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.floor(elapsedMs / STEP_MS + 1e-9) * STEP_MS;
}

/** SVG transform for a part with pivot (px, py): translate, then rotate and scale about the pivot. */
export function toTransform(p: PartPose, px: number, py: number): string {
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return `translate(${r(p.x + px)} ${r(p.y + py)}) rotate(${r(p.r)}) scale(${r(p.sx)} ${r(p.sy)}) translate(${r(-px)} ${r(-py)})`;
}
