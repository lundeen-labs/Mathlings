/**
 * Scene builder for the number-line manipulative — the data the new `interaction/`
 * runtime plays. This is the second renderer port (after `tenFrameScene.ts`): it
 * turns a `number_line_jump` {@link Activity} into a pure {@link Scene} — one
 * axis-constrained `marker` entity, a {@link SnapTarget} per integer tick, and a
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
 *
 * The line honours the item's `max` (its last stop) and `tick` (the gap between stops): Start
 * Here and Coconut Countdown draw stops 0 to 20, one per number; Vine Climb by Tens draws a stop
 * only every 10 (eleven stops for 0 to 100, ids `tick-0`, `tick-10` … `tick-100`), so the marker
 * can only ever rest on a decade and a hop is one stop of ten.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import {
  type Scene,
  type Entity,
  type SnapTarget,
  createScene,
} from "../interaction/scene";
// line layout helpers, constants and the spec type
import { asNumberLine, stopGap, stopValues, tickX, AXIS_Y, MARKER_R, type NumberLineSpec } from "../manipulatives/numberLineLayout";
import { markSize, sceneTier } from "./tier";

/**
 * Build one snap target per stop of the line (0, tick, 2·tick … max), each at its layout x on the
 * axis. Input: the line's spec. Returns the snaps in order. A stop's magnetic capture radius is
 * half the gap to its neighbour, so a release between two stops resolves to the nearer one and a
 * release reasonably close to a stop clicks into it.
 */
function buildTicks(spec: NumberLineSpec): SnapTarget[] {
  const radius = Math.round(stopGap(spec.tick) * 0.5); // half the distance to the next stop
  return stopValues(spec).map((n) => ({ // one snap object per stop
    id: `tick-${n}`, // the stop's number is in its id (the answer-derivation key)
    pos: { x: tickX(n, spec.tick), y: AXIS_Y }, // on the axis, at its stop
    radius, // capture radius
    capacity: 1, // the marker alone
    occupants: [], // empty until the marker lands
    accepts: ["marker"], // only the marker stops here
    a11yLabel: `tick ${n}`, // read by a screen reader with how full it is
  }));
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

  const snaps = buildTicks(spec); // one snap per stop of the line

  // The single axis-constrained marker, starting on (and occupying) the start tick.
  const startSnap = snaps.find((s) => s.id === `tick-${spec.start}`);
  const marker: Entity = {
    id: "marker",
    kind: "marker",
    pos: { x: tickX(spec.start, spec.tick), y: AXIS_Y }, // standing on its start stop
    shape: { type: "circle", r: markSize(MARKER_R, tier) },
    draggable: true,
    constraint: {
      type: "axis",
      from: { x: tickX(0, spec.tick), y: AXIS_Y }, // the first stop
      to: { x: tickX(spec.max, spec.tick), y: AXIS_Y }, // the last stop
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
