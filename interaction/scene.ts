/**
 * The manipulable object model — a pure, backend-agnostic scene graph the
 * interaction kernel mutates in response to gestures (from {@link arena}) or
 * keyboard moves. No React, no Pixi: a renderer reads {@link Scene.version} to
 * know when to re-draw, and the backend (or a headless test) drives the same
 * pure behaviors. Every mutating function bumps `version` so a memoized
 * consumer (React `useSyncExternalStore`, or the answer-derivation in the
 * session loop) re-reads on any change.
 *
 * "Home" design choice: when {@link beginDrag} lifts an entity we stash its
 * pre-drag center on `data._homeX`/`data._homeY` (and the snap it was in is
 * already vacated). A missed {@link endDrag} reverts `pos` to that home, so a
 * drag that lands nowhere snaps back to exactly where it started — including
 * the empty-tray "shelf" position for a never-placed counter.
 */

import type { Vec2, Rect } from "./geometry";
import { clamp, closestPointOnSegment, pointInRect, pointInCircle } from "./geometry";
import type { Answer } from "../player/kernel";
import { resolveSnap, type SnapResult } from "./snap";

export type EntityKind = "counter" | "rod" | "unit" | "marker" | "weight" | "key" | "slot";

export type Shape = { type: "rect"; w: number; h: number } | { type: "circle"; r: number };

export type Constraint =
  | { type: "axis"; from: Vec2; to: Vec2 } // marker locked to the number-line axis
  | { type: "rect"; bounds: Rect }
  | { type: "none" };

export interface Entity {
  id: string;
  kind: EntityKind;
  /** Scene-space center. */
  pos: Vec2;
  shape: Shape;
  draggable: boolean;
  constraint?: Constraint;
  /** Snap target id it currently sits in, or null (free / in-hand). */
  occupies: string | null;
  a11yLabel: string;
  tabIndexOrder: number;
  /** Free-form numeric/string scalars (e.g. {tickValue: 7}); also holds `_homeX`/`_homeY`. */
  data?: Record<string, number | string>;
}

export interface SnapTarget {
  id: string;
  pos: Vec2;
  /** Magnetic capture radius. */
  radius: number;
  /** cell = 1, group-of-ten zone = 10. */
  capacity: number;
  /** Entity ids snapped here. */
  occupants: string[];
  accepts: EntityKind[];
  a11yLabel: string;
}

export interface Scene {
  entities: Map<string, Entity>;
  snaps: SnapTarget[];
  allowPan: boolean;
  /** Bumped on any mutation (drives React/backend re-read). */
  version: number;
  deriveAnswer: (s: Scene) => Answer;
}

export function createScene(init: Omit<Scene, "version">): Scene {
  return { ...init, version: 0 };
}

export function bump(s: Scene): void {
  s.version++;
}

/** Vacate an entity from whatever snap currently holds it (mutates snap + entity). */
function vacate(s: Scene, entity: Entity): void {
  if (entity.occupies === null) return;
  const snap = s.snaps.find((sn) => sn.id === entity.occupies);
  if (snap !== undefined) {
    const idx = snap.occupants.indexOf(entity.id);
    if (idx !== -1) snap.occupants.splice(idx, 1);
  }
  entity.occupies = null;
}

/**
 * Lift an entity to start a drag: vacate its snap and record where it came from
 * (its home) so a missed drag can revert. Mark it in-hand (`occupies = null`).
 */
export function beginDrag(s: Scene, entityId: string): void {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return;
  entity.data = { ...(entity.data ?? {}), _homeX: entity.pos.x, _homeY: entity.pos.y };
  vacate(s, entity);
  bump(s);
}

/** Apply the entity's constraint, then set its position. */
export function dragTo(s: Scene, entityId: string, p: Vec2): void {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return;
  const c = entity.constraint;
  if (c !== undefined && c.type === "axis") {
    entity.pos = closestPointOnSegment(p, c.from, c.to);
  } else if (c !== undefined && c.type === "rect") {
    entity.pos = {
      x: clamp(p.x, c.bounds.x, c.bounds.x + c.bounds.w),
      y: clamp(p.y, c.bounds.y, c.bounds.y + c.bounds.h),
    };
  } else {
    entity.pos = { x: p.x, y: p.y };
  }
  bump(s);
}

/**
 * Resolve a drag release: snap to the nearest accepting target in range (set
 * `occupies`, push the occupant, center the entity on the snap), or revert to
 * the recorded home on a miss.
 */
export function endDrag(s: Scene, entityId: string): SnapResult {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return { snapId: null, pos: { x: 0, y: 0 } };

  const result = resolveSnap(s, entity);
  if (result.snapId !== null) {
    const snap = s.snaps.find((sn) => sn.id === result.snapId)!;
    entity.pos = { x: result.pos.x, y: result.pos.y };
    entity.occupies = snap.id;
    if (!snap.occupants.includes(entity.id)) snap.occupants.push(entity.id);
  } else {
    // miss → revert to home (set on beginDrag)
    const hx = entity.data?._homeX;
    const hy = entity.data?._homeY;
    if (typeof hx === "number" && typeof hy === "number") entity.pos = { x: hx, y: hy };
    entity.occupies = null;
  }
  bump(s);
  return result;
}

/**
 * Discrete tap / keypad-press hook. Default is a no-op; renderers that model a
 * toggle can pass a `data` flag key here later. Kept so the gesture arena's
 * "tap" resolution has a scene-level entry point even before any toggle is wired.
 */
export function tapEntity(s: Scene, entityId: string): void {
  const entity = s.entities.get(entityId);
  if (entity === undefined) return;
  // No default mutation; intentionally a no-op hook. Bump so consumers can
  // re-read derived state (a tap may change the derived answer in a renderer
  // that has subscribed its own toggle logic).
  bump(s);
}

/** KEYBOARD path: place an entity into a snap if it accepts the kind and has room. */
export function moveEntityToSnap(s: Scene, entityId: string, snapId: string): void {
  const entity = s.entities.get(entityId);
  const snap = s.snaps.find((sn) => sn.id === snapId);
  if (entity === undefined || snap === undefined) return;
  if (!snap.accepts.includes(entity.kind)) return;
  if (snap.occupants.length >= snap.capacity) return;
  vacate(s, entity); // leave any prior snap first
  entity.pos = { x: snap.pos.x, y: snap.pos.y };
  entity.occupies = snap.id;
  if (!snap.occupants.includes(entity.id)) snap.occupants.push(entity.id);
  bump(s);
}

function hitShape(p: Vec2, entity: Entity): boolean {
  if (entity.shape.type === "circle") {
    return pointInCircle(p, entity.pos, entity.shape.r);
  }
  // rect: pos is the center, so build a top-left rect from half-extents.
  const r: Rect = {
    x: entity.pos.x - entity.shape.w / 2,
    y: entity.pos.y - entity.shape.h / 2,
    w: entity.shape.w,
    h: entity.shape.h,
  };
  return pointInRect(p, r);
}

/** Hit-test the topmost draggable entity under a point (highest tabIndexOrder wins). */
export function entityAt(s: Scene, p: Vec2): Entity | null {
  const ordered = [...s.entities.values()]
    .filter((e) => e.draggable)
    .sort((a, b) => b.tabIndexOrder - a.tabIndexOrder);
  for (const e of ordered) {
    if (hitShape(p, e)) return e;
  }
  return null;
}
