import { describe, it, expect } from "vitest";
import { buildTenFrameScene, keyAndMiss, meadowBox, scatterPositions, solveTo, trayBox } from "./tenFrameScene";
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene";
import type { Activity, ActivityOf } from "../core/types";
import { gradeAnswer } from "../player/kernel";
import { CONTENT } from "../content";
import { kindKey } from "../core/kind";

function makeActivity(target: number, frames: 1 | 2): Activity {
  return {
    id: "tf",
    type: "ten_frame_build",
    target,
    frames,
    skills: ["number_sense.count"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("buildTenFrameScene", () => {
  it("builds frames*10 cell snap targets, each cap 1 accepting counters", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    expect(scene.snaps).toHaveLength(10);
    for (const snap of scene.snaps) {
      expect(snap.capacity).toBe(1);
      expect(snap.accepts).toEqual(["counter"]);
      expect(snap.occupants).toEqual([]);
    }
  });

  it("frames:2 builds 20 cells", () => {
    const scene = buildTenFrameScene(makeActivity(13, 2), "concrete");
    expect(scene.snaps).toHaveLength(20);
  });

  it("each cell snap carries a clear a11yLabel naming its index", () => {
    const scene = buildTenFrameScene(makeActivity(5, 1), "concrete");
    expect(scene.snaps[0].a11yLabel).toMatch(/cell 1/i);
    expect(scene.snaps[9].a11yLabel).toMatch(/cell 10/i);
  });

  it("provides at least `target` draggable counter entities of kind counter", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
    expect(counters.length).toBeGreaterThanOrEqual(7);
    for (const c of counters) {
      expect(c.draggable).toBe(true);
      expect(c.shape.type).toBe("circle");
      expect(c.occupies).toBeNull();
      expect(c.a11yLabel).toMatch(/counter/i);
    }
  });

  it("deriveAnswer returns count = 0 with an empty frame", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });
  });

  it("deriveAnswer counts cells occupied by a counter", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
    // place 3 counters into the first 3 cells
    moveEntityToSnap(scene, counters[0].id, scene.snaps[0].id);
    moveEntityToSnap(scene, counters[1].id, scene.snaps[1].id);
    moveEntityToSnap(scene, counters[2].id, scene.snaps[2].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 3 });
  });

  it("a placed-then-removed counter no longer counts", () => {
    const scene = buildTenFrameScene(makeActivity(7, 1), "concrete");
    const counters = [...scene.entities.values()].filter((e) => e.kind === "counter");
    moveEntityToSnap(scene, counters[0].id, scene.snaps[0].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
    // moving the same counter to a different cell keeps the total at 1 (vacates the old)
    moveEntityToSnap(scene, counters[0].id, scene.snaps[5].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
  });

  it("builds the same 10 cells and tray at concrete and pictorial; pictorial counters are smaller dots", () => {
    const concrete = buildTenFrameScene(makeActivity(6, 1), "concrete");
    const pictorial = buildTenFrameScene(makeActivity(6, 1), "pictorial");
    expect(pictorial.snaps).toHaveLength(10);
    expect([...pictorial.entities.keys()]).toEqual([...concrete.entities.keys()]);
    const c = concrete.entities.get("counter-0")!;
    const p = pictorial.entities.get("counter-0")!;
    expect(p.pos).toEqual(c.pos);
    expect(p.a11yLabel).toBe(c.a11yLabel);
    expect(p.shape.type === "circle" && c.shape.type === "circle" && p.shape.r < c.shape.r).toBe(true);
  });

  it("abstract is answered on the AbstractPad, so building a scene for it throws", () => {
    expect(() => buildTenFrameScene(makeActivity(6, 1), "abstract")).toThrow(/AbstractPad/);
  });

  it("throws on a non ten_frame_build activity", () => {
    const wrong = { ...makeActivity(5, 1), type: "make_ten", addend: 3 } as unknown as Activity;
    expect(() => buildTenFrameScene(wrong, "concrete")).toThrow();
  });
});

type TenFrame = ActivityOf<"ten_frame_build">;
const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };
const pieces = (s: Scene) => [...s.entities.values()];
const filled = (s: Scene) => s.snaps.filter((sn) => sn.occupants.length > 0).length;

describe("Firefly Count's scene (scatter)", () => {
  const scatter = (target: number, scatterSeed = target * 10 + 1): TenFrame => ({
    ...base,
    id: `s${target}`,
    type: "ten_frame_build",
    variant: "scatter",
    target,
    frames: 1,
    scatterSeed,
  });

  it("scatters exactly the target's fireflies in the meadow beside one empty frame", () => {
    for (let target = 2; target <= 10; target++) {
      const scene = buildTenFrameScene(scatter(target), "concrete");
      expect(scene.snaps).toHaveLength(10);
      expect(filled(scene)).toBe(0);
      expect(pieces(scene)).toHaveLength(target);
      const box = meadowBox();
      for (const e of pieces(scene)) {
        expect(e.draggable).toBe(true);
        expect(e.occupies).toBeNull();
        const r = e.shape.type === "circle" ? e.shape.r : 0;
        expect(e.pos.x - r).toBeGreaterThanOrEqual(box.x);
        expect(e.pos.x + r).toBeLessThanOrEqual(box.x + box.w);
        expect(e.pos.y - r).toBeGreaterThanOrEqual(box.y);
        expect(e.pos.y + r).toBeLessThanOrEqual(box.y + box.h);
      }
    }
  });

  it("never lets two fireflies overlap, for every seed the content uses", () => {
    for (const item of CONTENT.filter((c): c is TenFrame => kindKey(c) === "ten_frame_build:scatter")) {
      const at = scatterPositions(item.target, item.scatterSeed ?? 0);
      for (let i = 0; i < at.length; i++) {
        for (let j = i + 1; j < at.length; j++) {
          expect(Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y), item.id).toBeGreaterThanOrEqual(46); // a firefly is 44 px across
        }
      }
    }
  });

  it("draws the same scatter for a seed every time, and a different one for another seed", () => {
    expect(scatterPositions(7, 71)).toEqual(scatterPositions(7, 71));
    expect(scatterPositions(7, 71)).not.toEqual(scatterPositions(7, 72));
    // the three scatters of a total are three different pictures
    const pictures = CONTENT.filter((c): c is TenFrame => kindKey(c) === "ten_frame_build:scatter" && c.type === "ten_frame_build" && c.target === 6)
      .map((c) => JSON.stringify(scatterPositions(6, c.scatterSeed ?? 0)));
    expect(new Set(pictures).size).toBe(pictures.length);
  });

  it("names the fireflies by letter in reading order, so no name says how many there are", () => {
    const scene = buildTenFrameScene(scatter(7), "concrete");
    const sorted = pieces(scene).sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);
    expect(sorted.map((e) => e.a11yLabel)).toEqual(["A", "B", "C", "D", "E", "F", "G"].map((l) => `counter ${l}`));
    for (let i = 1; i < sorted.length; i++) {
      const [p, q] = [sorted[i - 1].pos, sorted[i].pos];
      expect(p.y < q.y || (p.y === q.y && p.x <= q.x)).toBe(true);
    }
    for (const e of sorted) expect(e.a11yLabel).not.toMatch(/\d/);
  });

  it("names no space and no firefly with a number, at either board tier, for every item", () => {
    // The stage reads "firefly J placed in <space>" as each one flies in; a numbered last space would
    // say the count before the child picks it.
    const items = CONTENT.filter((c): c is TenFrame => kindKey(c) === "ten_frame_build:scatter");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      for (const tier of ["concrete", "pictorial"] as const) {
        const scene = buildTenFrameScene(item, tier);
        for (const s of scene.snaps) expect(s.a11yLabel, `${item.id} ${tier}`).not.toMatch(/\d/);
        for (const e of pieces(scene)) expect(e.a11yLabel, `${item.id} ${tier}`).not.toMatch(/\d/);
      }
    }
    expect(buildTenFrameScene(scatter(4), "concrete").snaps[0].a11yLabel).toBe("a space in the jar");
    expect(buildTenFrameScene(scatter(4), "pictorial").snaps[0].a11yLabel).toBe("a space in the ten-frame");
  });

  it("sends a tapped firefly into the next space and a tapped jar firefly back to its spot in the meadow", () => {
    const scene = buildTenFrameScene(scatter(5), "concrete");
    const [first, second] = pieces(scene).sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);
    const home = { ...first.pos };
    tapEntity(scene, first.id);
    tapEntity(scene, second.id);
    expect(first.occupies).toBe("cell-0");
    expect(second.occupies).toBe("cell-1");
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 2 });
    tapEntity(scene, first.id);
    expect(first.occupies).toBeNull();
    expect(first.pos).toEqual(home);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
  });

  it("builds the same scatter at the pictorial tier, as dots", () => {
    const concrete = buildTenFrameScene(scatter(8), "concrete");
    const pictorial = buildTenFrameScene(scatter(8), "pictorial");
    expect(pieces(pictorial).map((e) => e.pos)).toEqual(pieces(concrete).map((e) => e.pos));
    const r = (s: Scene) => (pieces(s)[0].shape.type === "circle" ? (pieces(s)[0].shape as { r: number }).r : 0);
    expect(r(pictorial)).toBeLessThan(r(concrete));
  });
});

describe("One More Banana's scene (fill_to, removable prefill)", () => {
  const fill = (prefill: number, target: number): TenFrame => ({
    ...base,
    id: `f${prefill}-${target}`,
    type: "ten_frame_build",
    variant: "fill_to",
    prefill,
    target,
    frames: Math.max(prefill, target) >= 10 ? 2 : 1,
  });

  it("starts with the prefill in the first spaces, counted in the answer, and the rest of the bananas in the tray", () => {
    const scene = buildTenFrameScene(fill(4, 5), "concrete");
    expect(filled(scene)).toBe(4);
    expect(scene.snaps.slice(0, 4).every((sn) => sn.occupants.length === 1)).toBe(true);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 4 });
    expect(pieces(scene)).toHaveLength(10);
    expect(pieces(scene).filter((e) => e.occupies === null)).toHaveLength(6);
  });

  it("makes the prefill removable: draggable, a keyboard stop, and a tap sends it back to the tray", () => {
    const scene = buildTenFrameScene(fill(4, 3), "concrete");
    const inBasket = pieces(scene).filter((e) => e.occupies !== null);
    for (const e of inBasket) {
      expect(e.draggable).toBe(true);
      expect(e.data?.locked).toBeUndefined();
      expect(typeof e.data?._originY).toBe("number"); // a tray home to go back to
      expect(e.data?._originY as number).toBeGreaterThan(e.pos.y); // the tray is below the basket
    }
    // the bananas already in the basket come first in Tab order, in their spaces' order
    expect(inBasket.map((e) => e.tabIndexOrder).sort()).toEqual([0, 1, 2, 3]);
    tapEntity(scene, inBasket[inBasket.length - 1].id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 3 });
    expect(gradeAnswer(fill(4, 3), scene.deriveAnswer(scene)).correct).toBe(true);
  });

  it("keeps every tray home inside trayBox, the bananas taken out of the basket included, for every item", () => {
    const items = CONTENT.filter((c): c is TenFrame => kindKey(c) === "ten_frame_build:fill_to");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      for (const tier of ["concrete", "pictorial"] as const) {
        const scene = buildTenFrameScene(item, tier);
        const box = trayBox(item.frames);
        for (const e of pieces(scene).filter((p) => p.occupies !== null)) tapEntity(scene, e.id); // empty the basket
        expect(filled(scene), item.id).toBe(0);
        for (const e of pieces(scene)) {
          const r = e.shape.type === "circle" ? e.shape.r : 0;
          const where = `${item.id} ${tier} ${e.id}`;
          expect(e.pos.x - r, where).toBeGreaterThanOrEqual(box.x);
          expect(e.pos.x + r, where).toBeLessThanOrEqual(box.x + box.w);
          expect(e.pos.y - r, where).toBeGreaterThanOrEqual(box.y);
          expect(e.pos.y + r, where).toBeLessThanOrEqual(box.y + box.h);
        }
      }
    }
  });

  it("names the bananas in the basket 1 to prefill in their spaces' order, and the tray's on from there", () => {
    for (const [prefill, target] of [
      [1, 2],
      [4, 5],
      [12, 11],
    ]) {
      const scene = buildTenFrameScene(fill(prefill, target), "concrete");
      const inCells = scene.snaps.flatMap((sn) => sn.occupants).map((id) => scene.entities.get(id)?.a11yLabel);
      expect(inCells, `${prefill} -> ${target}`).toEqual(Array.from({ length: prefill }, (_, i) => `counter ${i + 1}`));
      const inTray = pieces(scene)
        .filter((e) => e.occupies === null)
        .sort((a, b) => a.tabIndexOrder - b.tabIndexOrder)
        .map((e) => e.a11yLabel);
      const supply = scene.snaps.length;
      expect(inTray, `${prefill} -> ${target}`).toEqual(Array.from({ length: supply - prefill }, (_, i) => `counter ${prefill + i + 1}`));
    }
  });

  it("starts the version past zero (the prefill moves), which the stage reads as an untouched board", () => {
    const scene = buildTenFrameScene(fill(6, 7), "concrete");
    expect(scene.version).toBeGreaterThan(0);
  });

  it("leaves room to add one even when the first ten is full", () => {
    const scene = buildTenFrameScene(fill(10, 9), "concrete");
    expect(scene.snaps).toHaveLength(20);
    expect(pieces(scene).filter((e) => e.occupies === null)).toHaveLength(10);
  });

  it("solves to one more and to one less, and its miss is the other way", () => {
    for (const [prefill, target] of [
      [4, 5],
      [6, 5],
      [19, 20],
      [11, 10],
    ]) {
      const a = fill(prefill, target);
      const [key, miss] = keyAndMiss(a);
      expect(miss).toBe(2 * prefill - target);
      for (const [v, right] of [
        [key, true],
        [miss, false],
      ] as const) {
        const scene = buildTenFrameScene(a, "concrete");
        solveTo(scene, a, v);
        expect(scene.deriveAnswer(scene), `${a.id} -> ${v}`).toEqual({ kind: "count", value: v });
        expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct).toBe(right);
      }
    }
  });
});

describe("Hop On the Log's scene (join, locked prefill counted in the total)", () => {
  const join = (prefill: number, target: number): TenFrame => ({
    ...base,
    id: `j${prefill}-${target}`,
    type: "ten_frame_build",
    variant: "join",
    prefill,
    target,
    frames: 1,
  });

  it("sits the frogs already there on the log, locked, and counts them in the total", () => {
    const scene = buildTenFrameScene(join(4, 7), "concrete");
    const locked = pieces(scene).filter((e) => e.data?.locked === 1);
    expect(locked).toHaveLength(4);
    for (const e of locked) {
      expect(e.draggable).toBe(false);
      expect(e.tabIndexOrder).toBe(-1);
    }
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 4 });
    tapEntity(scene, locked[0].id); // a locked frog never moves
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 4 });
  });

  it("waits one frog in the pond under each empty space, the second pond row for the bottom row", () => {
    const scene = buildTenFrameScene(join(3, 6), "concrete");
    const pond = pieces(scene).filter((e) => e.draggable);
    expect(pond).toHaveLength(7);
    const empty = scene.snaps.filter((sn) => sn.occupants.length === 0);
    pond.forEach((frog, i) => {
      expect(frog.pos.x).toBe(empty[i].pos.x);
      expect(frog.pos.y).toBeGreaterThan(empty[i].pos.y);
    });
    expect(new Set(pond.map((f) => f.pos.y)).size).toBe(2);
    // with the top row full, every frog waits on one pond row
    const bottomOnly = pieces(buildTenFrameScene(join(6, 8), "concrete")).filter((e) => e.draggable);
    expect(new Set(bottomOnly.map((e) => e.pos.y)).size).toBe(1);
  });

  it("solves to the total, and one under it is wrong", () => {
    for (const [prefill, target] of [
      [1, 2],
      [4, 7],
      [1, 10],
      [9, 10],
    ]) {
      const a = join(prefill, target);
      const [key, miss] = keyAndMiss(a);
      for (const [v, right] of [
        [key, true],
        [miss, false],
      ] as const) {
        const scene = buildTenFrameScene(a, "pictorial");
        solveTo(scene, a, v);
        expect(scene.deriveAnswer(scene), `${a.id} -> ${v}`).toEqual({ kind: "count", value: v });
        expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct).toBe(right);
      }
    }
  });
});
