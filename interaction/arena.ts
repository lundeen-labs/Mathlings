import type { Vec2 } from "./geometry";
import { dist } from "./geometry";
import type { PointerSample } from "./pointer";

export type { PointerSample } from "./pointer";

/**
 * Deterministic, rule-based gesture disambiguation — the touch "gesture arena".
 * This is NOT probabilistic: a small fixed rule set decides whether a pointer is
 * a tap, a drag, or part of a two-finger pan, so behaviour is unit-testable and
 * reproducible (important for a kids' app where surprising gesture recognition is
 * a usability failure). The arena keeps its own per-pointer origin + start time so
 * it is self-contained and does not depend on the {@link PointerStore}.
 *
 * Rules:
 *  1. `down` over a draggable entity → begin an undecided {tap, drag} candidate.
 *  2. `move` whose travel ≥ dragSlop → resolve **drag** once; stays resolved-drag.
 *  3. `up` with travel < dragSlop and within tapTimeout → resolve **tap**.
 *  4. `down` over empty space while another pointer is already down → resolve **pan**.
 *  5. `cancel` → clear that pointer's state, return null (the caller reverts).
 */

export type GestureKind = "tap" | "drag" | "pan";

export interface GestureThresholds {
  /** Scene-space distance a pointer must travel before a candidate becomes a drag. */
  dragSlop: number;
  /** Max ms between down and up for the gesture to still count as a tap. */
  tapTimeout: number;
  /** Number of simultaneous pointers that constitutes a pan (second finger). */
  panPointers: number;
}

export const DEFAULT_THRESHOLDS: GestureThresholds = {
  dragSlop: 8,
  tapTimeout: 1200,
  panPointers: 2,
};

/** Caller-provided hit-test result for the down position. */
export interface HitResult {
  entityId: string | null;
  draggable: boolean;
}

export interface ArenaResult {
  kind: GestureKind;
  pointerId: number;
  entityId: string | null;
}

export interface Arena {
  /**
   * Feed one sample plus its hit-test. Returns a resolved {@link ArenaResult} the
   * first time a gesture is decided, or null while still undecided / already
   * resolved / after a cancel.
   */
  resolve(sample: PointerSample, hit: HitResult | null): ArenaResult | null;
}

interface ArenaTrack {
  start: Vec2;
  startedAt: number;
  entityId: string | null;
  resolved: boolean;
}

export function createArena(thresholds: Partial<GestureThresholds> = {}): Arena {
  const t: GestureThresholds = { ...DEFAULT_THRESHOLDS, ...thresholds };
  const tracks = new Map<number, ArenaTrack>();

  return {
    resolve(sample: PointerSample, hit: HitResult | null): ArenaResult | null {
      const { pointerId, phase, pos, timeStamp } = sample;

      if (phase === "down") {
        // Rule 4: a down on empty space while another pointer is live → pan.
        const overEmpty = hit === null || hit.entityId === null;
        if (overEmpty && tracks.size > 0) {
          return { kind: "pan", pointerId, entityId: null };
        }
        // Rule 1: down over a draggable entity begins an undecided candidate.
        if (hit !== null && hit.draggable) {
          tracks.set(pointerId, {
            start: { x: pos.x, y: pos.y },
            startedAt: timeStamp,
            entityId: hit.entityId,
            resolved: false,
          });
        }
        return null;
      }

      const track = tracks.get(pointerId);

      if (phase === "cancel") {
        // Rule 5: clear state, caller reverts.
        tracks.delete(pointerId);
        return null;
      }

      if (track === undefined) return null; // unknown / already-resolved pointer

      if (phase === "move") {
        if (track.resolved) return null;
        const travel = dist(track.start, pos);
        // Rule 2: cross the slop threshold → drag (latched).
        if (travel >= t.dragSlop) {
          track.resolved = true;
          return { kind: "drag", pointerId, entityId: track.entityId };
        }
        return null;
      }

      // phase === "up"
      tracks.delete(pointerId);
      if (track.resolved) return null; // already a drag — no tap on release
      const travel = dist(track.start, pos);
      const elapsed = timeStamp - track.startedAt;
      // Rule 3: short distance + within the tap timeout → tap.
      if (travel < t.dragSlop && elapsed <= t.tapTimeout) {
        return { kind: "tap", pointerId, entityId: track.entityId };
      }
      return null;
    },
  };
}
