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
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import {
  type Scene,
  type Entity,
  type SnapTarget,
  createScene,
} from "../interaction/scene";
import { asNumberLine, tickX, AXIS_Y, MARKER_R } from "../manipulatives/numberLineLayout";

/**
 * Magnetic capture radius for a tick. Half the inter-tick pitch (≈22px for the
 * default 44px gap) so a release between two ticks resolves to whichever is
 * nearer, and a release reasonably close to a tick clicks into it.
 */
const TICK_SNAP_R = Math.round((44 /* TICK_GAP */) * 0.5);

/** Build the 0..max tick snap targets along the axis from the shared layout. */
function buildTicks(max: number): SnapTarget[] {
  const ticks: SnapTarget[] = [];
  for (let n = 0; n <= max; n++) {
    ticks.push({
      id: `tick-${n}`,
      pos: { x: tickX(n), y: AXIS_Y },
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
 * cpaLevel branching: `concrete` is the full draggable-marker runtime (the primary
 * path and the only one the engine currently emits at K-2 entry). The param is
 * accepted and threaded for all levels so the adapter can pass it down, but the
 * pictorial/abstract VISUAL variants are a follow-up (see TODO below) — we render
 * the same draggable scene rather than fake a finished pictorial/abstract surface.
 *
 * TODO(cpa): pictorial → render the line with the jump arcs from `start` drawn as
 * non-interactive hops to read off the landing tick; abstract → a numeral keypad
 * commit. Both are additive: a different entity/snap build keyed on `cpaLevel`,
 * same `deriveAnswer` contract. Tracked for the CPA pass.
 */
export function buildNumberLineScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  // asNumberLine narrows the union (throws on the wrong type) and derives `max`.
  const spec = asNumberLine(activity);
  // cpaLevel is threaded; concrete is the implemented visual. See TODO(cpa) above.
  void cpaLevel;

  const snaps = buildTicks(spec.max);

  // The single axis-constrained marker, starting on (and occupying) the start tick.
  const startSnap = snaps.find((s) => s.id === `tick-${spec.start}`);
  const marker: Entity = {
    id: "marker",
    kind: "marker",
    pos: { x: tickX(spec.start), y: AXIS_Y },
    shape: { type: "circle", r: MARKER_R },
    draggable: true,
    constraint: {
      type: "axis",
      from: { x: tickX(0), y: AXIS_Y },
      to: { x: tickX(spec.max), y: AXIS_Y },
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
