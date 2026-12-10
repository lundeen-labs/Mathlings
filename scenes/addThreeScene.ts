/**
 * Scene builder for Coral Garden's three schools (`add_three`): add three numbers by making a ten.
 *
 * Top: two coral ten-frames, cells `cell-0`…`cell-19` (the first ten, then the next). Bottom: three
 * anemone rooms, one per school, each school's fish home in its room with its number in a bubble
 * under it. Each school is its own fish shape (clownfish, tang, puffer), so the schools stay told
 * apart by outline as they move. The child swims the fish up into the ten-frames; filling the first
 * ten from the two schools that make ten is the strategy the hints name, and the full ten plus the
 * ones on the next frame reads the total.
 *
 * deriveAnswer = the fish in the ten-frames, the total `gradeAnswer` checks. A fish tapped in a cell
 * swims back to its own room.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Entity, type Scene, type SnapTarget, createScene } from "../interaction/scene";
import type { AddThree } from "../core/garden";
import { markSize, sceneTier } from "./tier";
import { FISH } from "./barModelScene";

/** A ten-frame cell (scene px). */
export const GARDEN_CELL = 52;
/** The two ten-frames' left edges and their top. */
export const FRAME_X = [40, 324] as const;
export const FRAME_TOP = 16;
/** The three school rooms: left edges, top, size (three rows of three fish). */
export const ROOM = { w: 150, h: 116, top: 172 } as const;
export const ROOM_X = [54, 237, 420] as const;
const ROOM_COLS = 3;
const ROOM_PITCH = { x: 48, y: 36 } as const;

function asAddThree(activity: Activity): AddThree {
  if (activity.type !== "add_three") throw new Error(`buildAddThreeScene received a ${activity.type} activity`);
  return activity;
}

/** The centre of ten-frame cell `i` (0-9 the first frame, 10-19 the second). */
export function cellCentre(i: number): { x: number; y: number } {
  const frame = i < 10 ? 0 : 1;
  const k = i % 10;
  return { x: FRAME_X[frame] + (k % 5) * GARDEN_CELL + GARDEN_CELL / 2, y: FRAME_TOP + Math.floor(k / 5) * GARDEN_CELL + GARDEN_CELL / 2 };
}

const SCHOOL_NAMES = ["first", "second", "third"] as const;

export function buildAddThreeScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const a = asAddThree(activity);
  const tier = sceneTier(cpaLevel);
  const w = markSize(FISH.w, tier);
  const h = markSize(FISH.h, tier);

  const snaps: SnapTarget[] = Array.from({ length: 20 }, (_, i) => ({
    id: `cell-${i}`,
    pos: cellCentre(i),
    radius: Math.round(GARDEN_CELL * 0.75),
    capacity: 1,
    occupants: [],
    accepts: ["counter"],
    a11yLabel: `${i < 10 ? "first" : "second"} ten-frame, space ${(i % 10) + 1}`,
    size: { w: GARDEN_CELL, h: GARDEN_CELL },
  }));

  const entities = new Map<string, Entity>();
  let order = 0;
  a.addends.forEach((n, school) => {
    // The school sits in the middle of its room, three to a row.
    const cols = Math.min(ROOM_COLS, n);
    const rows = Math.ceil(n / ROOM_COLS);
    const left = ROOM_X[school] + (ROOM.w - (cols - 1) * ROOM_PITCH.x) / 2;
    const top = ROOM.top + (ROOM.h - (rows - 1) * ROOM_PITCH.y) / 2;
    for (let i = 0; i < n; i++) {
      const id = `school-${school}-${i}`;
      entities.set(id, {
        id,
        kind: "counter",
        pos: { x: left + (i % ROOM_COLS) * ROOM_PITCH.x, y: top + Math.floor(i / ROOM_COLS) * ROOM_PITCH.y },
        shape: { type: "rect", w, h },
        draggable: true,
        occupies: null,
        a11yLabel: `counter ${i + 1} of the ${SCHOOL_NAMES[school]} school`,
        tabIndexOrder: order++,
        data: { fish: school },
      });
    }
  });

  return createScene({
    entities,
    snaps,
    allowPan: false,
    deriveAnswer: (s: Scene): Answer => ({ kind: "count", value: s.snaps.reduce((n, sn) => n + sn.occupants.length, 0) }),
  });
}
