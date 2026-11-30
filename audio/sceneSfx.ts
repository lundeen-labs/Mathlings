/**
 * Board sounds from scene events (docs/plans/specs/audio-music-sfx.md section 2.5, with the definitions the
 * critique's M4 asked for): every manipulative, free play and the warm-up emit the same pickup and drop events
 * (interaction/scene.ts), so one app-wide scene tap gives them all their sounds.
 *
 *   pickup                     -> `pickup` (nothing sounds while a piece is dragged: dragTo emits nothing)
 *   drop into a slot           -> `snap`, with the count and the pan below
 *   drop back into the slot it was lifted from (a regrouped ten that missed) -> `return`
 *   drag that landed nowhere   -> `return` (it slides home)
 *   tap that took a piece off  -> `pickup` (a deliberate take-away is a lift, never a "miss" sound)
 *
 * count: how many pieces of the dropped piece's kind now sit in slots that accept that kind, the board's locked
 * pre-fills included (Make Ten's addend counts on from its last cell, like a ten-frame you can hear). A rod
 * counts as one rod: rods and units climb their own scales. A number-line marker always sounds count 1 (the same
 * note wherever it lands: no tick).
 * pan: the piece's x across the board's own width (its snaps and the pieces' starting places), -0.4 to 0.4.
 */
import type { Entity, Scene, SceneEvent } from "../interaction/scene";
import type { SfxOptions } from "./sound";
import type { SfxEvent } from "./soundIds";

/** How many pieces of this piece's kind sit in slots that accept that kind (see above). */
export function placedCount(scene: Scene, entity: Entity): number {
  if (entity.constraint?.type === "axis") return 1; // a marker sounds one note wherever it lands
  let count = 0;
  for (const snap of scene.snaps) {
    if (!snap.accepts.includes(entity.kind)) continue;
    for (const id of snap.occupants) if (scene.entities.get(id)?.kind === entity.kind) count += 1;
  }
  return Math.max(1, count);
}

/** The piece's pan, from its x across the board's width: -0.4 (left edge) to 0.4 (right edge); 0 on a point board. */
export function boardPan(scene: Scene, x: number): number {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  const see = (v: unknown) => {
    if (typeof v !== "number" || !Number.isFinite(v)) return;
    min = Math.min(min, v);
    max = Math.max(max, v);
  };
  for (const snap of scene.snaps) {
    const half = snap.size ? snap.size.w / 2 : 0;
    see(snap.pos.x - half);
    see(snap.pos.x + half);
  }
  for (const e of scene.entities.values()) {
    see(e.pos.x);
    see(e.data?._originX);
  }
  if (!(max > min)) return 0;
  const share = (x - min) / (max - min); // 0 at the left edge, 1 at the right
  return Math.round(Math.max(-0.4, Math.min(0.4, (share - 0.5) * 0.8)) * 100) / 100;
}

/**
 * The effect a scene event makes. Inputs: the event and its scene. Returns the effect's name and options, or null.
 */
export function sceneSound(ev: SceneEvent, scene: Scene): { event: SfxEvent; opts: SfxOptions } | null {
  const entity = scene.entities.get(ev.entityId);
  if (!entity) return null;
  const pan = boardPan(scene, entity.pos.x);
  if (ev.type === "pickup") return { event: "pickup", opts: { pan } };
  if (ev.snapId === null) return { event: ev.via === "tap" ? "pickup" : "return", opts: { pan } };
  const cameHome = ev.via === "drag" && entity.data?._homeSnap === ev.snapId; // back into the slot it left
  if (cameHome) return { event: "return", opts: { pan } };
  return { event: "snap", opts: { count: placedCount(scene, entity), pan } };
}
