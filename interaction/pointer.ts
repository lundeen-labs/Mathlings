import type { Vec2 } from "./geometry";
import { dist } from "./geometry";

/**
 * Backend-agnostic pointer state machine. The rendering backend (Pixi/DOM) feeds
 * normalized {@link PointerSample}s — it has already mapped client → scene space
 * and merged mouse/touch/pen into one stream — and this reducer keeps a per-pointer
 * {@link PointerTrack}. The `travel` field is the slop test the gesture arena reads:
 * the *cumulative max* distance from the press origin, so a drag that wanders out
 * and returns near the start still registers as having moved.
 */

export type PointerPhase = "down" | "move" | "up" | "cancel";
export type PointerType = "touch" | "pen" | "mouse";

export interface PointerSample {
  pointerId: number;
  phase: PointerPhase;
  /** Scene-space position (backend already mapped client → scene). */
  pos: Vec2;
  /** [0,1]; 0 when the device doesn't report pressure (treat as full press). */
  pressure: number;
  pointerType: PointerType;
  timeStamp: number;
}

export interface PointerTrack {
  pointerId: number;
  start: Vec2;
  current: Vec2;
  /** Cumulative max distance from `start` so far (slop test). */
  travel: number;
  startedAt: number;
  pointerType: PointerType;
}

export interface PointerStore {
  tracks: Map<number, PointerTrack>;
}

export function createPointerStore(): PointerStore {
  return { tracks: new Map() };
}

/**
 * Fold one sample into the store. Mutates and returns the same store (mutable
 * store pattern). `down` begins a track at travel 0; `move` updates `current` and
 * grows `travel` by the running max; `up`/`cancel` drop the track. A `move`/`up`/
 * `cancel` for an unknown pointerId is a safe no-op.
 */
export function reducePointer(store: PointerStore, s: PointerSample): PointerStore {
  if (s.phase === "down") {
    store.tracks.set(s.pointerId, {
      pointerId: s.pointerId,
      start: { x: s.pos.x, y: s.pos.y },
      current: { x: s.pos.x, y: s.pos.y },
      travel: 0,
      startedAt: s.timeStamp,
      pointerType: s.pointerType,
    });
    return store;
  }

  if (s.phase === "up" || s.phase === "cancel") {
    store.tracks.delete(s.pointerId);
    return store;
  }

  // move
  const track = store.tracks.get(s.pointerId);
  if (track === undefined) return store; // unknown pointer — no-op
  track.current = { x: s.pos.x, y: s.pos.y };
  track.travel = Math.max(track.travel, dist(track.start, s.pos));
  return store;
}
