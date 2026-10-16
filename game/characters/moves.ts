/**
 * Small authoring helpers for character clips: keyframe shorthand, a merge for part tracks, and
 * the motions many animals share (breath, hop, wave, nod). Each animal still writes its own clip
 * for every state; these only keep the numbers readable.
 */

import type { Clip, Ease, Face, FaceKey, Key, PartTracks, Track } from "./clip";

export type Parts = Record<string, PartTracks>;

export function k(t: number, v: number, e?: Ease): Key {
  return e === undefined ? [t, v] : [t, v, e];
}

export function face(eyes: Face["eyes"], mouth: Face["mouth"]): Face {
  return { eyes, mouth };
}

export function faces(...keys: [number, Face][]): FaceKey[] {
  return keys.map(([at, f]) => ({ at, face: f }));
}

/** Merge part track maps. Two tracks on the same part and channel are joined and sorted by time. */
export function merge(...maps: Parts[]): Parts {
  const out: Parts = {};
  for (const map of maps) {
    for (const [part, tracks] of Object.entries(map)) {
      const target: PartTracks = { ...(out[part] ?? {}) };
      for (const [channel, track] of Object.entries(tracks) as [keyof PartTracks, Track][]) {
        const existing = target[channel];
        target[channel] = existing ? [...existing, ...track].sort((a, b) => a[0] - b[0]) : track;
      }
      out[part] = target;
    }
  }
  return out;
}

export function clip(duration: number, parts: Parts, extra: Omit<Clip, "duration" | "parts"> = {}): Clip {
  return { duration, parts, ...extra };
}

/**
 * Swing between +amp and -amp `count` times from t0 to t1 and come to rest at `rest`.
 * Used for waves, wags, sways and flaps.
 */
export function swing(t0: number, t1: number, count: number, amp: number, rest = 0, base = rest): Track {
  const keys: Key[] = [k(t0, base)];
  const step = (t1 - t0) / (count * 2 + 1);
  for (let i = 0; i < count * 2; i++) keys.push(k(t0 + step * (i + 1), i % 2 === 0 ? rest + amp : rest - amp, "inOut"));
  keys.push(k(t1, rest, "inOut"));
  return keys;
}

/** Go to `v` and come back: a there-and-back move on one channel. */
export function there(t0: number, tIn: number, tHold: number, tOut: number, v: number, rest = 0, e: Ease = "inOut"): Track {
  return [k(t0, rest), k(tIn, v, e), k(tHold, v), k(tOut, rest, e)];
}

/** The idle breath: a 2 s loop of the body swelling and the head riding up with it. */
export function breath(amount = 0.035, headLift = 2.5, period = 2000): Parts {
  const h = period / 2;
  return {
    body: { sy: [k(0, 1), k(h, 1 + amount, "inOut"), k(period, 1, "inOut")], sx: [k(0, 1), k(h, 1 + amount * 0.4, "inOut"), k(period, 1, "inOut")] },
    head: { y: [k(0, 0), k(h, -headLift, "inOut"), k(period, 0, "inOut")] },
  };
}

/**
 * Hops of the whole character: a squash before take-off, a stretch in the air, a squash on
 * landing. `hops` is a list of [start ms, air time ms, height in rig units]. The ground shadow
 * shrinks while the character is up.
 */
export function hops(list: readonly (readonly [number, number, number])[], squash = 0.12): Parts {
  const y: Key[] = [];
  const sy: Key[] = [];
  const sx: Key[] = [];
  const shadow: Key[] = [];
  list.forEach(([start, air, height], i) => {
    const up = start + 90;
    const peak = up + air / 2;
    const land = up + air;
    // The landing squash recovers before the next take-off, so keys stay in time order.
    const next = list[i + 1]?.[0] ?? Number.POSITIVE_INFINITY;
    const settle = Math.min(200, Math.max(60, next - land - 1));
    const squashAt = Math.min(50, settle / 2);
    y.push(k(start, 0), k(up, 0), k(peak, -height, "out"), k(land, 0, "in"));
    sy.push(k(start, 1), k(up, 1 - squash, "out"), k(up + 70, 1 + squash * 0.6, "out"), k(land - 40, 1), k(land + squashAt, 1 - squash * 0.8, "out"), k(land + settle, 1, "back"));
    sx.push(k(start, 1), k(up, 1 + squash * 0.8, "out"), k(up + 70, 1 - squash * 0.4, "out"), k(land - 40, 1), k(land + squashAt, 1 + squash * 0.7, "out"), k(land + settle, 1, "back"));
    shadow.push(k(start, 1), k(up, 1), k(peak, Math.max(0.45, 1 - height / 80), "out"), k(land, 1, "in"));
  });
  const byTime = (a: Key, b: Key) => a[0] - b[0];
  return { root: { y: y.sort(byTime), sy: sy.sort(byTime), sx: sx.sort(byTime) }, shadow: { sx: shadow.sort(byTime), sy: [...shadow] } };
}

/** A nod: the head dips and lifts `count` times. */
export function nods(t0: number, t1: number, count: number, depth = 5, tilt = 0): Parts {
  const keys: Key[] = [k(t0, 0)];
  const step = (t1 - t0) / (count * 2);
  for (let i = 0; i < count; i++) {
    keys.push(k(t0 + step * (2 * i + 1), depth, "inOut"), k(t0 + step * (2 * i + 2), 0, "inOut"));
  }
  const parts: Parts = { head: { y: keys } };
  if (tilt !== 0) {
    const head = parts.head as PartTracks;
    head.r = keys.map(([t, v, e]) => (e === undefined ? k(t, (v / depth) * tilt) : k(t, (v / depth) * tilt, e)));
  }
  return parts;
}
