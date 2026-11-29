/**
 * Scene builder for Octopus Cave's pearl path (`number_path`) on the `interaction/` runtime: one
 * draggable `marker` (Inky on the concrete tier, a plain pin on the pictorial one) and one capacity-1
 * {@link SnapTarget} per pearl in the item's window of three strings of ten (`pearl-<n>`). The marker
 * begins on its start pearl, so an untouched path derives the start.
 *
 * Moves: a drag drops Inky on the nearest pearl (magnetic, half a pitch); a tap on a pearl, a step
 * button or an arrow key moves him with `moveEntityToSnap`. `deriveAnswer` reads the pearl the marker
 * occupies and reports `{ kind: "position", value: n }`, which `gradeAnswer` compares with the target.
 */
import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { createScene, type Entity, type Scene, type SnapTarget } from "../interaction/scene";
import { asNumberPath, PEARL_R, pearlPos, SCENE_H, SCENE_W, windowNumbers } from "../manipulatives/numberPathLayout";
import { markSize, sceneTier } from "./tier";

/** The id of the snap for pearl n. */
export const pearlId = (n: number): string => `pearl-${n}`;

/** The number on a `pearl-<n>` snap id, or null for any other id. */
export function pearlNumber(snapId: string | null): number | null {
  const m = snapId === null ? null : /^pearl-(\d+)$/.exec(snapId);
  return m === null ? null : Number(m[1]);
}

/** Build the pearl-path scene for an activity at the concrete or pictorial tier. */
export function buildNumberPathScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asNumberPath(activity);
  const tier = sceneTier(cpaLevel);
  const snaps: SnapTarget[] = windowNumbers(spec).map((n) => ({
    id: pearlId(n),
    pos: pearlPos(spec, n),
    radius: 60, // reaches half-way to every neighbour, across and between strings
    capacity: 1,
    occupants: [],
    accepts: ["marker"],
    a11yLabel: `pearl ${n}`,
    size: { w: PEARL_R * 2, h: PEARL_R * 2 },
  }));
  const home = snaps.find((s) => s.id === pearlId(spec.start));
  const marker: Entity = {
    id: "marker",
    kind: "marker",
    pos: home ? { ...home.pos } : pearlPos(spec, spec.start),
    shape: { type: "circle", r: markSize(PEARL_R, tier) },
    draggable: true,
    // Kept on the board: a drag can never carry Inky out of the cave.
    constraint: { type: "rect", bounds: { x: 0, y: 0, w: SCENE_W, h: SCENE_H } },
    occupies: home?.id ?? null,
    a11yLabel: "marker",
    tabIndexOrder: 0,
    data: { pearl: spec.start },
  };
  if (home) home.occupants.push(marker.id);

  const deriveAnswer = (s: Scene): Answer => {
    const m = s.entities.get("marker");
    const n = pearlNumber(m?.occupies ?? null);
    return { kind: "position", value: n ?? spec.start };
  };

  const scene = createScene({ entities: new Map([[marker.id, marker]]), snaps, allowPan: false, deriveAnswer });
  // Inky has no tray: a drop off the pearls puts him back on the pearl he left, and a tap on him
  // leaves him where he is (the runtime's "no origin" rule, as for a regrouped ten).
  const placed = scene.entities.get(marker.id);
  if (placed?.data) {
    delete placed.data._originX;
    delete placed.data._originY;
  }
  return scene;
}
