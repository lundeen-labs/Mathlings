/**
 * Magnetic snapping and the base-ten "group of ten" regroup. Pure functions over
 * the {@link Scene}: {@link resolveSnap} is the "click into place" rule the drag
 * release reads; {@link collapseGroupOfTen} / {@link breakRod} are the concrete
 * place-value compose/decompose that turn ten unit cubes into a rod and back —
 * the manipulative *is* the concept (regrouping), not a separate animation.
 */

import { dist } from "./geometry";
import { bump, type Entity, type Scene } from "./scene";

export interface SnapResult {
  snapId: string | null;
  pos: { x: number; y: number };
}

/**
 * Nearest snap whose `accepts` includes the entity's kind, that is not full, and
 * whose center is within its radius of the entity. Ties broken by nearest, then
 * snap id (lexicographic) for determinism. Returns the snap's center on a hit,
 * else the entity's own position with a null id.
 *
 * A dragged piece is where the pointer is, so a slot drawn away from its `pos`
 * (a pan on a tilted seesaw, {@link Scene.snapOffset}) is measured where it is
 * drawn, as a press is ({@link Scene.hitOffset}): a stone lifted a little way up
 * off a pan hanging low is off it, not caught by where the level pan would be.
 */
export function resolveSnap(s: Scene, entity: Entity): SnapResult {
  let best: { snap: (typeof s.snaps)[number]; d: number } | null = null;
  for (const snap of s.snaps) {
    if (!snap.accepts.includes(entity.kind)) continue;
    if (snap.occupants.length >= snap.capacity) continue;
    const off = s.snapOffset?.(snap);
    const d = dist(entity.pos, off === undefined ? snap.pos : { x: snap.pos.x + off.x, y: snap.pos.y + off.y });
    if (d > snap.radius) continue;
    if (
      best === null ||
      d < best.d ||
      (d === best.d && snap.id < best.snap.id)
    ) {
      best = { snap, d };
    }
  }
  if (best === null) return { snapId: null, pos: { x: entity.pos.x, y: entity.pos.y } };
  return { snapId: best.snap.id, pos: { x: best.snap.pos.x, y: best.snap.pos.y } };
}

let rodSeq = 0;
let unitSeq = 0;

/**
 * When a capacity-10 snap is full of "unit" entities, regroup: remove the ten
 * units and spawn one "rod" occupying the snap (place-value compose).
 */
export function collapseGroupOfTen(s: Scene, snapId: string): void {
  const snap = s.snaps.find((sn) => sn.id === snapId);
  if (snap === undefined) return;
  if (snap.capacity !== 10) return;
  if (snap.occupants.length < 10) return;

  const occupants = snap.occupants.map((id) => s.entities.get(id)).filter((e): e is Entity => e !== undefined);
  if (occupants.length < 10 || !occupants.every((e) => e.kind === "unit")) return;

  for (const e of occupants) s.entities.delete(e.id);

  const rodId = `rod-${rodSeq++}`;
  s.entities.set(rodId, {
    id: rodId,
    kind: "rod",
    pos: { x: snap.pos.x, y: snap.pos.y },
    shape: { type: "rect", w: 12, h: 120 },
    draggable: true,
    occupies: snap.id,
    a11yLabel: "ten-rod",
    tabIndexOrder: 0,
  });
  snap.occupants = [rodId];
  bump(s);
}

/**
 * Inverse of {@link collapseGroupOfTen}: remove the rod and spawn ten free
 * (in-hand) "unit" entities near its position (place-value decompose). The snap
 * the rod occupied is vacated.
 */
export function breakRod(s: Scene, rodId: string): void {
  const rod = s.entities.get(rodId);
  if (rod === undefined || rod.kind !== "rod") return;

  const snap = rod.occupies !== null ? s.snaps.find((sn) => sn.id === rod.occupies) : undefined;
  if (snap !== undefined) {
    const idx = snap.occupants.indexOf(rodId);
    if (idx !== -1) snap.occupants.splice(idx, 1);
  }

  s.entities.delete(rodId);

  for (let i = 0; i < 10; i++) {
    const id = `unit-${unitSeq++}`;
    s.entities.set(id, {
      id,
      kind: "unit",
      pos: { x: rod.pos.x + i * 4, y: rod.pos.y },
      shape: { type: "rect", w: 12, h: 12 },
      draggable: true,
      occupies: null, // free / in-hand
      a11yLabel: "unit",
      tabIndexOrder: 0,
    });
  }
  bump(s);
}
