/**
 * Scene builder for the number-line manipulative — the data the new `interaction/`
 * runtime plays. This is the second renderer port (after `tenFrameScene.ts`): it
 * turns a `number_line_jump` {@link Activity} into a pure {@link Scene} — one
 * axis-constrained `marker` entity, a {@link SnapTarget} per drawn tick (every whole
 * number, or every ten when the item's `interval` is 10), and a
 * `deriveAnswer` that reports the tick the marker currently sits on. The adapter
 * component ({@link import("../manipulatives/NumberLine").default}) feeds this to
 * {@link import("../interaction/useInteraction").useInteraction}; the kernel owns
 * all gesture/keyboard behavior, so this file is just geometry + the answer rule.
 *
 * Direct-manipulation model (replaces the old tap-a-tick toggle): the child DRAGS
 * the marker along the axis and releases it onto a tick. The marker carries an
 * `axis` {@link Constraint} (endpoints from `numberLineLayout`), so a free drag is
 * projected back onto the track (the kernel's {@link import("../interaction/scene").dragTo}
 * applies `closestPointOnSegment`); the magnetic snap then clicks it onto the
 * nearest tick. Each tick is a capacity-1 snap that `accepts: ["marker"]`.
 *
 * Start tick occupancy: the marker BEGINS occupying its `start` tick's snap, so an
 * untouched line derives `{ kind: "position", value: start }` — matching how the
 * old renderer initialised `pos = start`. Because the marker holds that snap, the
 * other capacity-1 ticks stay empty and addressable (the DOM keyboard path skips
 * full snaps but not the one the marker itself occupies).
 *
 * Geometry comes from `manipulatives/numberLineLayout.ts` (the shared tick grid +
 * axis), kept so the snap centers line up exactly with the drawn axis — the DOM
 * mirror and the Pixi canvas both read these same scene positions. `deriveAnswer`
 * reads the marker's occupied snap and parses the tick value from its `tick-<n>`
 * id, which satisfies `gradeAnswer` (value === activity.target) for number_line_jump.
 */

import type { Activity, ActivityOf, CpaLevel } from "../core/types";
import { numberKey, type Answer } from "../player/kernel";
import {
  type Scene,
  type Entity,
  type SnapTarget,
  createScene,
  moveEntityToSnap,
} from "../interaction/scene";
import { asNumberLine, tickValues, tickX, AXIS_Y, MARKER_R } from "../manipulatives/numberLineLayout";
import { markSize, sceneTier } from "./tier";

/**
 * Magnetic capture radius for a tick. Half the inter-tick pitch (≈22px for the
 * default 44px gap) so a release between two ticks resolves to whichever is
 * nearer, and a release reasonably close to a tick clicks into it.
 */
const TICK_SNAP_R = Math.round((44 /* TICK_GAP */) * 0.5);

/**
 * Build the tick snap targets along the axis from the shared layout: one per drawn tick, 0..max in
 * steps of `interval` (every whole number on most lines, every ten on Vine Climb by Tens). Each id
 * carries the tick's value, `tick-<n>`, so a ten's tick is `tick-40`.
 */
function buildTicks(max: number, interval: number): SnapTarget[] {
  const ticks: SnapTarget[] = [];
  for (const n of tickValues(max, interval)) {
    ticks.push({
      id: `tick-${n}`,
      pos: { x: tickX(n, interval), y: AXIS_Y },
      radius: TICK_SNAP_R,
      capacity: 1,
      occupants: [],
      accepts: ["marker"],
      a11yLabel: `tick ${n}`,
    });
  }
  return ticks;
}

/** Read the tick value `n` from a `tick-<n>` snap id (the answer-derivation key). */
function tickValueOf(snapId: string): number | null {
  const m = /^tick-(\d+)$/.exec(snapId);
  return m === null ? null : Number(m[1]);
}

/**
 * Compose the number-line scene for an activity at a CPA level.
 *
 * Tiers: `concrete` is the frog on lily pads along a log; `pictorial` keeps the
 * same ticks, the same axis constraint and the same drag/arrow-key moves with the
 * frog shrunk to a plain marker (the renderer draws a plain line with tick marks,
 * and one hop arc per number from `start` to wherever the marker sits, so the jump
 * is drawn as it is made). The answer rule is identical at both tiers. `abstract`
 * is answered on the AbstractPad ("3 + 4 = ?"), so the renderer never builds a
 * scene for it and {@link sceneTier} rejects it here.
 */
export function buildNumberLineScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  // asNumberLine narrows the union (throws on the wrong type) and derives `max`.
  const spec = asNumberLine(activity);
  const tier = sceneTier(cpaLevel);

  const snaps = buildTicks(spec.max, spec.interval);

  // The single axis-constrained marker, starting on (and occupying) the start tick.
  const startSnap = snaps.find((s) => s.id === `tick-${spec.start}`);
  const marker: Entity = {
    id: "marker",
    kind: "marker",
    pos: { x: tickX(spec.start, spec.interval), y: AXIS_Y },
    shape: { type: "circle", r: markSize(MARKER_R, tier) },
    draggable: true,
    constraint: {
      type: "axis",
      from: { x: tickX(0, spec.interval), y: AXIS_Y },
      to: { x: tickX(spec.max, spec.interval), y: AXIS_Y },
    },
    occupies: startSnap?.id ?? null,
    a11yLabel: "marker",
    tabIndexOrder: 0,
    data: { tickValue: spec.start },
  };
  if (startSnap !== undefined) startSnap.occupants.push(marker.id);

  const entities = new Map<string, Entity>([[marker.id, marker]]);

  /**
   * The answer = the tick value of the snap the marker currently occupies. We read
   * the marker's `occupies` snap id and parse `n` from `tick-<n>`; a marker that is
   * mid-air (occupies null) falls back to its `data.tickValue` (the last resolved
   * tick / the start). This matches `gradeAnswer`'s `value === activity.target`.
   */
  const deriveAnswer = (s: Scene): Answer => {
    const m = s.entities.get("marker");
    let value: number | null = null;
    if (m !== undefined && m.occupies !== null) value = tickValueOf(m.occupies);
    if (value === null) {
      const d = m?.data?.tickValue;
      value = typeof d === "number" ? d : spec.start;
    }
    return { kind: "position", value };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}

/** Play the board to `value` the way a child would: the marker onto tick `value`. Used by the CPA round-trip test. */
export function solveTo(scene: Scene, _activity: ActivityOf<"number_line_jump">, value: number): void {
  moveEntityToSnap(scene, "marker", `tick-${value}`);
}

/**
 * The answer key, and a neighbouring value the same board can hold: the tick one before the key's
 * (one `interval` back), or the one after it when the key is the first tick.
 */
export function keyAndMiss(activity: ActivityOf<"number_line_jump">): [number, number] {
  const key = numberKey(activity);
  const interval = activity.interval ?? 1;
  return [key, key === 0 ? interval : key - interval];
}
