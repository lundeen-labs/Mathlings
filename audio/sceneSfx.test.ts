import { describe, it, expect, afterEach } from "vitest";
import {
  beginDrag,
  createScene,
  dragTo,
  endDrag,
  type Entity,
  moveEntityToSnap,
  type Scene,
  type SceneEvent,
  setSceneTap,
  type SnapTarget,
  tapEntity,
} from "../interaction/scene";
import { boardPan, placedCount, sceneSound } from "./sceneSfx";

const piece = (id: string, x: number, over: Partial<Entity> = {}): Entity => ({
  id, kind: "counter", pos: { x, y: 200 }, shape: { type: "circle", r: 10 }, draggable: true, occupies: null,
  a11yLabel: id, tabIndexOrder: 0, ...over,
});
const cell = (id: string, x: number, over: Partial<SnapTarget> = {}): SnapTarget => ({
  id, pos: { x, y: 0 }, radius: 20, capacity: 1, occupants: [], accepts: ["counter"], a11yLabel: id, ...over,
});

/** A ten-frame row of five cells across x 0..400 and five counters in a tray, with every sound it makes recorded. */
function board(extra: { entities?: Entity[]; snaps?: SnapTarget[] } = {}) {
  const entities = extra.entities ?? [0, 1, 2, 3, 4].map((i) => piece(`c${i}`, 100 + i * 50));
  const snaps = extra.snaps ?? [0, 1, 2, 3, 4].map((i) => cell(`s${i}`, i * 100));
  const scene: Scene = createScene({ entities: new Map(entities.map((e) => [e.id, e])), snaps, allowPan: false, deriveAnswer: () => ({ kind: "count", value: 0 }) });
  const heard: string[] = [];
  setSceneTap((ev: SceneEvent, sc: Scene) => {
    const sound = sceneSound(ev, sc);
    if (sound) heard.push(sound.event === "snap" ? `snap:${sound.opts.count}` : sound.event);
  });
  return { scene, heard };
}

afterEach(() => setSceneTap(null));

describe("board sounds", () => {
  it("lifts with pickup and seats with snap, counting up the frame (1, 2, 3) by tap, key and drag alike", () => {
    const { scene, heard } = board();
    tapEntity(scene, "c0"); // tap-to-place
    moveEntityToSnap(scene, "c1", "s1"); // keyboard
    beginDrag(scene, "c2");
    dragTo(scene, "c2", { x: 200, y: 0 });
    endDrag(scene, "c2"); // drag
    expect(heard).toEqual(["snap:1", "snap:2", "pickup", "snap:3"]);
  });

  it("slides home with return when a drag lands nowhere, and lifts when a tap takes a piece off", () => {
    const { scene, heard } = board();
    beginDrag(scene, "c0");
    dragTo(scene, "c0", { x: 1000, y: 1000 });
    endDrag(scene, "c0");
    tapEntity(scene, "c1"); // placed
    tapEntity(scene, "c1"); // taken off again: a deliberate take-away
    expect(heard).toEqual(["pickup", "return", "snap:1", "pickup"]);
  });

  it("plays return, not snap, when a regrouped ten that missed goes back into its own slot (critique M4)", () => {
    const rod = piece("ten", 0, { kind: "rod", occupies: "tens", data: {} });
    const tens = cell("tens", 0, { accepts: ["rod"], capacity: 9, occupants: ["ten"] });
    const { scene, heard } = board({ entities: [rod], snaps: [tens] });
    delete scene.entities.get("ten")!.data!._originX; // born in place: no tray to go back to
    delete scene.entities.get("ten")!.data!._originY;
    beginDrag(scene, "ten");
    dragTo(scene, "ten", { x: 5000, y: 5000 });
    endDrag(scene, "ten");
    expect(heard).toEqual(["pickup", "return"]);
  });

  it("counts on from locked pre-fills, counts rods as rods, and gives a number-line marker one note", () => {
    const fixed = [0, 1, 2].map((i) => piece(`f${i}`, i * 100, { occupies: `s${i}`, draggable: false, data: { locked: 1 } }));
    const snaps = [0, 1, 2, 3, 4].map((i) => cell(`s${i}`, i * 100, i < 3 ? { occupants: [`f${i}`] } : {}));
    const added = piece("c0", 300);
    const { scene } = board({ entities: [...fixed, added], snaps });
    moveEntityToSnap(scene, "c0", "s3");
    expect(placedCount(scene, scene.entities.get("c0")!)).toBe(4); // Make Ten: 3 locked + the one added

    const rod = piece("r", 0, { kind: "rod" });
    const unit = piece("u", 0, { kind: "unit" });
    const mixed = createScene({
      entities: new Map([["r", rod], ["u", unit]]),
      snaps: [cell("t", 0, { accepts: ["rod"], capacity: 9, occupants: ["r"] }), cell("o", 100, { accepts: ["unit"], capacity: 9, occupants: ["u"] })],
      allowPan: false, deriveAnswer: () => ({ kind: "count", value: 0 }),
    });
    expect(placedCount(mixed, rod)).toBe(1);
    expect(placedCount(mixed, unit)).toBe(1);

    const marker = piece("m", 0, { kind: "marker", constraint: { type: "axis", from: { x: 0, y: 0 }, to: { x: 400, y: 0 } } });
    expect(placedCount(mixed, marker)).toBe(1);
  });

  it("pans by the piece's place across the board: -0.4 at the left edge, 0.4 at the right", () => {
    const { scene } = board();
    expect(boardPan(scene, 0)).toBe(-0.4);
    expect(boardPan(scene, 400)).toBe(0.4);
    expect(boardPan(scene, 200)).toBe(0);
    const point = createScene({ entities: new Map(), snaps: [cell("only", 50)], allowPan: false, deriveAnswer: () => ({ kind: "count", value: 0 }) });
    expect(boardPan(point, 50)).toBe(0);
  });
});
