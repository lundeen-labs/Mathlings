import { describe, it, expect } from "vitest";
import {
  buildMakeTenScene,
  keyAndMiss,
  LEAF_ID,
  leafSupply,
  sandBox,
  sandPosition,
  SHELL_CENTERS,
  SHELL_LEFT,
  SHELL_RIGHT,
  solveTo,
  ZONE,
} from "./makeTenScene";
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene";
import { resolveSnap } from "../interaction/snap";
import { nearestSnapInDirection } from "../interaction/backends/DomBackend";
import { anotherWay, gradeAnswer } from "../player/kernel";
import { hintsFor } from "../content/hintLibrary";
import type { Activity, ActivityOf } from "../core/types";
import { makeTenVariants } from "../content/generators/makeTen";

function makeActivity(addend: number): Activity {
  return {
    id: `make_ten:${addend}`,
    type: "make_ten",
    addend,
    skills: ["fluency.make_ten"],
    cpa: "concrete",
    promptAudio: `make_ten.${addend}`,
  };
}

/** Ids of the empty (non-pre-filled) cell snaps, in order. */
function emptyCellIds(addend: number): string[] {
  const ids: string[] = [];
  for (let i = addend; i < 10; i++) ids.push(`cell-${i}`);
  return ids;
}

/** Ids of the tray counters the child can drag. */
function trayCounterIds(scene: ReturnType<typeof buildMakeTenScene>): string[] {
  return [...scene.entities.values()]
    .filter((e) => e.draggable && e.kind === "counter")
    .sort((a, b) => a.tabIndexOrder - b.tabIndexOrder)
    .map((e) => e.id);
}

describe("buildMakeTenScene", () => {
  it("throws on the wrong activity type", () => {
    const bad: Activity = {
      id: "x",
      type: "ten_frame_build",
      target: 3,
      frames: 1,
      skills: ["number_sense.count"],
      cpa: "concrete",
      promptAudio: "a",
    };
    expect(() => buildMakeTenScene(bad, "concrete")).toThrow(/buildMakeTenScene received a ten_frame_build/);
  });

  it("creates 10 cell snaps; the first `addend` are pre-occupied, the rest empty", () => {
    const scene = buildMakeTenScene(makeActivity(3), "concrete");
    expect(scene.snaps).toHaveLength(10);
    // first 3 pre-filled
    for (let i = 0; i < 3; i++) {
      const snap = scene.snaps.find((s) => s.id === `cell-${i}`)!;
      expect(snap.occupants.length).toBe(1);
    }
    // remaining 7 empty
    for (let i = 3; i < 10; i++) {
      const snap = scene.snaps.find((s) => s.id === `cell-${i}`)!;
      expect(snap.occupants.length).toBe(0);
    }
  });

  it("pre-fill counters are LOCKED (not draggable); tray supplies exactly the complement", () => {
    const addend = 3;
    const scene = buildMakeTenScene(makeActivity(addend), "concrete");
    const all = [...scene.entities.values()].filter((e) => e.kind === "counter");
    const locked = all.filter((e) => !e.draggable);
    const tray = all.filter((e) => e.draggable);
    expect(locked).toHaveLength(addend); // 3 pre-fills, all locked
    expect(tray).toHaveLength(10 - addend); // 7 draggable, the complement
  });

  it("deriveAnswer counts ONLY child-added counters, not the locked pre-fills", () => {
    const addend = 4;
    const scene = buildMakeTenScene(makeActivity(addend), "concrete");
    // Before the child does anything: locked pre-fills occupy cells, but answer = 0.
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });

    // Child drags every tray counter into the empty cells → complement placed.
    const counters = trayCounterIds(scene);
    const empties = emptyCellIds(addend);
    expect(counters).toHaveLength(10 - addend);
    counters.forEach((cid, k) => moveEntityToSnap(scene, cid, empties[k]));

    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 10 - addend });
  });

  it("a short fill commits fewer than the complement", () => {
    const addend = 6;
    const scene = buildMakeTenScene(makeActivity(addend), "concrete");
    const counters = trayCounterIds(scene); // 4 available
    const empties = emptyCellIds(addend); // 4 empty cells
    // Place only 2 of the 4.
    moveEntityToSnap(scene, counters[0], empties[0]);
    moveEntityToSnap(scene, counters[1], empties[1]);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 2 });
  });

  it("pictorial: same cells, pre-fills and answer rule, with counters shrunk to dot marks", () => {
    const concrete = buildMakeTenScene(makeActivity(2), "concrete");
    const scene = buildMakeTenScene(makeActivity(2), "pictorial");
    expect(scene.snaps.map((s) => s.id)).toEqual(concrete.snaps.map((s) => s.id));
    const r = (sc: typeof scene, id: string) => {
      const shape = sc.entities.get(id)!.shape;
      return shape.type === "circle" ? shape.r : 0;
    };
    expect(r(scene, "counter-0")).toBeLessThan(r(concrete, "counter-0"));
    expect(r(scene, "prefill-0")).toBeLessThan(r(concrete, "prefill-0"));
    const counters = trayCounterIds(scene);
    const empties = emptyCellIds(2);
    counters.forEach((cid, k) => moveEntityToSnap(scene, cid, empties[k]));
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 8 });
  });

  it("abstract is answered on the AbstractPad, so building a scene for it throws", () => {
    expect(() => buildMakeTenScene(makeActivity(2), "abstract")).toThrow(/AbstractPad/);
  });
});

describe("the make-ten tray", () => {
  it("never stacks one counter on another, for every addend and tier", () => {
    for (let addend = 0; addend <= 9; addend++) {
      for (const tier of ["concrete", "pictorial"] as const) {
        const pieces = [...buildMakeTenScene(makeActivity(addend), tier).entities.values()].filter((e) => e.draggable);
        for (let i = 0; i < pieces.length; i++) {
          for (let j = i + 1; j < pieces.length; j++) {
            const a = pieces[i];
            const b = pieces[j];
            const r = a.shape.type === "circle" ? a.shape.r : 0;
            expect(Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y), `make_ten:${addend} ${tier} ${a.id}/${b.id}`).toBeGreaterThanOrEqual(2 * r);
          }
        }
      }
    }
  });
});

const bond = (variant: "hidden" | "spill", whole: number, addend: number): ActivityOf<"make_ten"> => ({
  id: `make_ten:${variant}-${whole}-${addend}`,
  type: "make_ten",
  variant,
  whole,
  addend,
  skills: ["operations.number_bonds_10"],
  cpa: "concrete",
  promptAudio: "a",
});
const free = (s: Scene) => [...s.entities.values()].filter((e) => e.draggable).sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);
const snap = (s: Scene, id: string) => s.snaps.find((sn) => sn.id === id)!;

describe("Under the Leaf's board", () => {
  it("shows the part in sight as fixed pieces in no slot, a leaf that takes the whole, and a basket of two more than the whole", () => {
    const scene = buildMakeTenScene(bond("hidden", 8, 5), "concrete");
    expect(scene.snaps.map((s) => s.id)).toEqual([LEAF_ID]);
    const leaf = snap(scene, LEAF_ID);
    expect(leaf.capacity).toBe(8);
    expect(leaf.drawnAs).toBe(LEAF_ID); // the board's decor draws the leaf, not the Stage
    const seen = [...scene.entities.values()].filter((e) => !e.draggable);
    expect(seen).toHaveLength(5);
    for (const e of seen) expect(e.occupies).toBeNull();
    expect(free(scene)).toHaveLength(10);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });
  });

  it("never fills the basket with the whole, so it never reads as the ones in all", () => {
    for (let whole = 2; whole <= 10; whole++) {
      expect(leafSupply(whole), `${whole}`).toBe(whole + 2);
      const scene = buildMakeTenScene(bond("hidden", whole, 1), "pictorial");
      expect(free(scene), `${whole}`).toHaveLength(leafSupply(whole));
      // the leaf still takes no more than the whole: put every banana on it and it holds the whole
      for (const e of free(scene)) moveEntityToSnap(scene, e.id, LEAF_ID);
      expect(scene.deriveAnswer(scene), `${whole}`).toEqual({ kind: "count", value: whole });
    }
  });

  it("counts only the bananas on the leaf, so the key grades right and every other count does not", () => {
    const a = bond("hidden", 8, 5);
    for (let v = 0; v <= 8; v++) {
      const scene = buildMakeTenScene(a, "concrete");
      solveTo(scene, a, v);
      const answer = scene.deriveAnswer(scene);
      expect(answer).toEqual({ kind: "count", value: v });
      expect(gradeAnswer(a, answer).correct, `${v} on the leaf`).toBe(v === 3);
    }
  });

  it("lets the board reach the whole, the shown part and too many (the tags the kind declares)", () => {
    const a = bond("hidden", 8, 5);
    const tags = new Set<string | undefined>();
    for (let v = 0; v <= 8; v++) {
      const scene = buildMakeTenScene(a, "pictorial");
      solveTo(scene, a, v);
      tags.add(gradeAnswer(a, scene.deriveAnswer(scene)).misconceptionTag);
    }
    expect(tags).toEqual(new Set([undefined, "bond.off-by-one", "bond.repeated-part", "bond.parts-exceed-whole", "bond.part-as-whole"]));
  });

  it("keeps every resting banana outside the leaf's magnet, and every tray banana a key press below it", () => {
    for (let whole = 2; whole <= 10; whole++) {
      const scene = buildMakeTenScene(bond("hidden", whole, 1), "concrete");
      for (const e of free(scene)) {
        expect(resolveSnap(scene, e).snapId, `${whole}: ${e.id} at rest`).toBeNull();
        expect(nearestSnapInDirection(e, scene.snaps, "up"), `${whole}: ArrowUp from ${e.id}`).toBe(LEAF_ID);
      }
    }
  });

  it("tap-to-place puts a tray banana on the leaf, and a tap on a placed one takes it back", () => {
    const scene = buildMakeTenScene(bond("hidden", 6, 2), "concrete");
    const [first] = free(scene);
    tapEntity(scene, first.id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
    tapEntity(scene, first.id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });
  });
});

describe("Coconut Spill's board", () => {
  it("starts with the shown split in the two shells and nothing on the sand", () => {
    const scene = buildMakeTenScene(bond("spill", 7, 3), "concrete");
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "partition", parts: [3, 4] });
    expect(free(scene)).toHaveLength(7);
    for (const id of [SHELL_LEFT, SHELL_RIGHT]) {
      expect(snap(scene, id).capacity).toBe(7);
      expect(snap(scene, id).drawnAs).toBe(id);
    }
    expect(gradeAnswer(bond("spill", 7, 3), scene.deriveAnswer(scene)).misconceptionTag).toBe("bond.repeated-split");
  });

  it("names the shells by what is drawn: shells with coconuts, groups with dots", () => {
    expect(snap(buildMakeTenScene(bond("spill", 5, 2), "concrete"), SHELL_LEFT).a11yLabel).toBe("left shell");
    expect(snap(buildMakeTenScene(bond("spill", 5, 2), "pictorial"), SHELL_RIGHT).a11yLabel).toBe("right group");
  });

  /**
   * Where a held coconut is aimed after `presses` arrow presses, stepping from the last aim as the
   * Stage does. The first press can aim at the coconut's own shell (its centre lies that way), so the
   * other shell is at most two presses away.
   */
  function aimAfter(scene: Scene, entityId: string, dir: "left" | "right", presses: number): string | null {
    const e = scene.entities.get(entityId)!;
    let from = e;
    let aim: string | null = null;
    for (let i = 0; i < presses; i++) {
      const next = nearestSnapInDirection(from, scene.snaps, dir);
      if (next === null) break;
      aim = next;
      from = { ...e, pos: snap(scene, next).pos };
    }
    return aim;
  }

  it("moves coconuts between the shells by key (two arrow presses at most), and grades the split each move makes", () => {
    const a = bond("spill", 7, 3);
    const scene = buildMakeTenScene(a, "concrete");
    for (const e of free(scene)) {
      const toward = e.occupies === SHELL_LEFT ? "right" : "left";
      expect(aimAfter(scene, e.id, toward, 2), e.id).toBe(e.occupies === SHELL_LEFT ? SHELL_RIGHT : SHELL_LEFT);
    }
    const fromLeft = free(scene).find((e) => e.occupies === SHELL_LEFT)!;
    moveEntityToSnap(scene, fromLeft.id, SHELL_RIGHT);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "partition", parts: [2, 5] });
    expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct).toBe(true);
  });

  it("sends a tapped coconut to the sand (in neither part) and a second tap into the shell the worked way grows", () => {
    const a = bond("spill", 7, 5); // 5 left, 2 right: the worked way is 4 and 3, so the right shell grows
    expect(anotherWay(a)).toEqual([4, 3]);
    const scene = buildMakeTenScene(a, "concrete");
    const coconut = free(scene).find((e) => e.occupies === SHELL_LEFT)!;
    tapEntity(scene, coconut.id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "partition", parts: [4, 2] });
    expect(gradeAnswer(a, scene.deriveAnswer(scene)).misconceptionTag).toBe("bond.left-out"); // one on the sand
    tapEntity(scene, coconut.id);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "partition", parts: [4, 3] });
    expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct).toBe(true);
  });

  it("makes the worked way by tapping one coconut from the ringed shell twice, for every item", () => {
    for (const a of makeTenVariants().filter((v): v is ActivityOf<"make_ten"> => v.type === "make_ten" && v.variant === "spill")) {
      const [left, right] = anotherWay(a);
      // the shell the narrowed hint rings: the one the worked way takes a coconut from
      const ringed = hintsFor(a).narrowed.highlight;
      const giver = left < a.addend ? SHELL_LEFT : SHELL_RIGHT;
      expect(ringed, a.id).toEqual({ kind: "pulse-snap", snapId: giver });
      const scene = buildMakeTenScene(a, "concrete");
      const coconut = free(scene).find((e) => e.occupies === giver)!;
      tapEntity(scene, coconut.id); // to the sand
      tapEntity(scene, coconut.id); // into the first shell with room: the one the worked way grows
      expect(scene.deriveAnswer(scene), a.id).toEqual({ kind: "partition", parts: [left, right] });
      expect(gradeAnswer(a, scene.deriveAnswer(scene)).correct, a.id).toBe(true);
    }
  });

  it("lets the board make every tag the kind declares: the shown split, one shell holding them all, one left out", () => {
    const a = bond("spill", 6, 2);
    const tags = new Set<string | undefined>();
    for (let v = 0; v <= 6; v++) {
      const scene = buildMakeTenScene(a, "pictorial");
      solveTo(scene, a, v);
      tags.add(gradeAnswer(a, scene.deriveAnswer(scene)).misconceptionTag);
    }
    const scene = buildMakeTenScene(a, "pictorial");
    tapEntity(scene, free(scene)[0].id);
    tags.add(gradeAnswer(a, scene.deriveAnswer(scene)).misconceptionTag);
    expect(tags).toEqual(new Set([undefined, "bond.repeated-split", "bond.part-as-whole", "bond.left-out"]));
  });

  it("lays the sand in rows of five under the right shell, clear of the guide's corner at the board's lower left", () => {
    for (let whole = 4; whole <= 10; whole++) {
      const box = sandBox(whole);
      const right = SHELL_CENTERS[SHELL_RIGHT];
      // the sand's left edge (a coconut's radius and the patch's margin past the first spot) is right of the right shell's left edge
      expect(box.x0 - 34, `${whole}`).toBeGreaterThanOrEqual(right.x - ZONE.w / 2);
      expect(box.x1 - box.x0, `${whole}`).toBeLessThanOrEqual(4 * 52); // five a row at most
      expect(box.y1 - box.y0, `${whole}`).toBe(whole > 5 ? 52 : 0); // two rows for a whole past five
      for (let i = 0; i < whole; i++) {
        const p = sandPosition(i, whole);
        expect(p.x).toBeGreaterThanOrEqual(box.x0);
        expect(p.x).toBeLessThanOrEqual(box.x1);
        expect(p.y).toBeGreaterThanOrEqual(box.y0);
        expect(p.y).toBeLessThanOrEqual(box.y1);
      }
    }
  });

  it("keeps every coconut on the sand outside both shells' magnets, under a shell an arrow key can reach", () => {
    for (let whole = 4; whole <= 10; whole++) {
      const scene = buildMakeTenScene(bond("spill", whole, 1), "concrete");
      for (const e of free(scene)) tapEntity(scene, e.id); // every coconut onto the sand
      for (const e of free(scene)) {
        expect(e.occupies, e.id).toBeNull();
        expect(resolveSnap(scene, e).snapId, `${whole}: ${e.id} on the sand`).toBeNull();
        const reach = (["up", "left", "right"] as const).map((d) => nearestSnapInDirection(e, scene.snaps, d));
        expect(reach.some((id) => id !== null), `${whole}: ${e.id}`).toBe(true);
      }
    }
  });

  it("solves to the key's left shell and misses with the shown split", () => {
    const a = bond("spill", 9, 4);
    const [key, miss] = keyAndMiss(a);
    const right = buildMakeTenScene(a, "concrete");
    solveTo(right, a, key);
    expect(gradeAnswer(a, right.deriveAnswer(right)).correct).toBe(true);
    const wrong = buildMakeTenScene(a, "concrete");
    solveTo(wrong, a, miss);
    expect(wrong.deriveAnswer(wrong)).toEqual({ kind: "partition", parts: [4, 5] });
  });
});
