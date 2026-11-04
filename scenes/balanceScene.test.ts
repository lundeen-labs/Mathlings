import { describe, it, expect } from "vitest";
import { boardBounds, buildBalanceScene, keyAndMiss, PAN_SNAP_ID, solveTo, takeBasket } from "./balanceScene";
import { asBalance, PIVOT_X, PIVOT_Y, SCENE_H, SCENE_W } from "../manipulatives/balanceLayout";
import { sceneBounds } from "../game/Stage";
import type { Activity, ActivityOf, Expr } from "../core/types";
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene";
import { nearestSnapInDirection } from "../interaction/backends/DomBackend";
import { gradeAnswer } from "../player/kernel";
import { balanceVariants } from "../content/generators/balance";
import { tiersFor } from "../core/kind";

function makeActivity(left: Expr, right: Expr, missing: "left" | "right"): Activity {
  return {
    id: "bal",
    type: "balance_equation",
    left,
    right,
    missing,
    skills: ["equality.balance"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

// left = 3 + 4 (= 7), right = 7, missing = "right" -> child builds 7 weights.
const ACTIVITY = makeActivity({ left: 3, op: "+", right: 4 }, 7, "right");

describe("buildBalanceScene", () => {
  it("narrows only balance_equation activities (throws otherwise)", () => {
    const wrong = {
      id: "x",
      type: "ten_frame_build",
      target: 5,
      frames: 1,
      skills: [],
      cpa: "concrete",
      promptAudio: "a",
    } as unknown as Activity;
    expect(() => buildBalanceScene(wrong, "concrete")).toThrow(/ten_frame_build/);
  });

  it("builds exactly one pan snap that accepts weights with high capacity", () => {
    const scene = buildBalanceScene(ACTIVITY, "concrete");
    expect(scene.snaps).toHaveLength(1);
    const pan = scene.snaps[0];
    expect(pan.accepts).toEqual(["weight"]);
    expect(pan.capacity).toBeGreaterThanOrEqual(7);
    expect(pan.occupants).toEqual([]);
  });

  it("supplies a tray of draggable weight entities (enough to reach the answer)", () => {
    const scene = buildBalanceScene(ACTIVITY, "concrete");
    const weights = [...scene.entities.values()].filter((e) => e.kind === "weight");
    expect(weights.length).toBeGreaterThanOrEqual(7);
    for (const w of weights) {
      expect(w.draggable).toBe(true);
      expect(w.occupies).toBeNull();
    }
  });

  it("deriveAnswer counts occupants on the pan -> {kind:count}", () => {
    const scene = buildBalanceScene(ACTIVITY, "concrete");
    // empty pan -> 0
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });

    // place 7 weights on the pan via the scene snap occupant model
    const pan = scene.snaps[0];
    const weights = [...scene.entities.values()].filter((e) => e.kind === "weight").slice(0, 7);
    for (const w of weights) {
      w.occupies = pan.id;
      pan.occupants.push(w.id);
    }
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 7 });
  });

  it("deriveAnswer at the key value matches gradeAnswer's expected key (7)", () => {
    // The known side (left = 3+4 = 7) is the answer key; missing pan must hold 7.
    const scene = buildBalanceScene(ACTIVITY, "concrete");
    const pan = scene.snaps[0];
    const weights = [...scene.entities.values()].filter((e) => e.kind === "weight").slice(0, 7);
    for (const w of weights) {
      w.occupies = pan.id;
      pan.occupants.push(w.id);
    }
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 7 });
  });

  it("missing left vs right both produce a single pan and the same key", () => {
    const left = buildBalanceScene(makeActivity(5, { left: 2, op: "+", right: 3 }, "left"), "concrete");
    expect(left.snaps).toHaveLength(1);
    // shown side is the right expr (2+3 = 5); the missing left pan must hold 5.
    const weights = [...left.entities.values()].filter((e) => e.kind === "weight");
    expect(weights.length).toBeGreaterThanOrEqual(5);
  });
});

const operand = (left: Expr, right: Expr, missing: "left" | "right", unknown: "left" | "right", variant: "turnaround" | "any_slot" = "any_slot"): ActivityOf<"balance_equation"> => ({
  id: "probe",
  type: "balance_equation",
  variant,
  left,
  right,
  missing,
  unknown,
  skills: ["equality.unknown_position"],
  cpa: "concrete",
  promptAudio: "a",
});
const pan = (s: Scene) => s.snaps.find((sn) => sn.id === PAN_SNAP_ID)!;
const tray = (s: Scene) => [...s.entities.values()].filter((e) => e.draggable).sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);

describe("an unknown operand of a sum (Swap Sides, Mystery Stone +)", () => {
  const swap = operand({ left: 3, op: "+", right: 5 }, { left: 5, op: "+", right: 3 }, "right", "right", "turnaround"); // 3 + 5 = 5 + ?

  it("starts the missing pan with the known operand's stones, locked and resting on the pan", () => {
    const scene = buildBalanceScene(swap, "concrete");
    const given = [...scene.entities.values()].filter((e) => !e.draggable);
    expect(given).toHaveLength(5);
    for (const g of given) {
      expect(g.occupies).toBe(PAN_SNAP_ID);
      expect(g.data?.locked).toBe(1);
    }
    expect(new Set(given.map((g) => `${g.pos.x},${g.pos.y}`)).size).toBe(5); // laid out, not piled on one point
    expect(pan(scene).occupants).toHaveLength(5);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 }); // the given stones are not the answer
  });

  it("counts only the stones the child adds, so the beam's full load is the side's value", () => {
    for (let v = 0; v <= 10; v++) {
      const scene = buildBalanceScene(swap, "pictorial");
      solveTo(scene, swap, v);
      expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: v });
      expect(pan(scene).occupants).toHaveLength(5 + v);
      expect(gradeAnswer(swap, scene.deriveAnswer(scene)).correct, `${v} added`).toBe(v === 3);
    }
  });

  it("lets the board reach the sum and the number beside the box (the kind's tags), within the pan's room", () => {
    const tags = new Set<string | undefined>();
    for (let v = 0; v <= 8; v++) {
      const scene = buildBalanceScene(swap, "concrete");
      solveTo(scene, swap, v);
      tags.add(gradeAnswer(swap, scene.deriveAnswer(scene)).misconceptionTag);
    }
    expect(tags).toEqual(new Set([undefined, "equality.off-by-one", "properties.turnaround-unknown", "equality.total-in-box"]));
    for (const a of balanceVariants()) {
      if (!tiersFor(a).includes("concrete")) continue;
      const scene = buildBalanceScene(a, "concrete");
      expect(pan(scene).capacity, a.id).toBeGreaterThanOrEqual(pan(scene).occupants.length + tray(scene).length);
    }
  });

  it("keeps every tray stone an ArrowUp below a right pan, given stones or not", () => {
    for (const a of [swap, operand(9, { left: 1, op: "+", right: 8 }, "right", "left")]) {
      const scene = buildBalanceScene(a, "concrete");
      for (const e of tray(scene)) expect(nearestSnapInDirection(e, scene.snaps, "up"), e.id).toBe(PAN_SNAP_ID);
    }
  });

  it("lays every operand board's tray on the right half under the floor, on the fitted board, an arrow key from the pan", () => {
    const adds = balanceVariants().filter((a) => a.type === "balance_equation" && asBalance(a).mode === "add" && tiersFor(a).includes("concrete"));
    expect(new Set(adds.map((a) => a.type === "balance_equation" && a.missing))).toEqual(new Set(["left", "right"]));
    for (const a of adds) {
      for (const tier of ["concrete", "pictorial"] as const) {
        const scene = buildBalanceScene(a, tier);
        const board = sceneBounds(scene.entities.values(), scene.snaps, boardBounds(a));
        expect(boardBounds(a).h, a.id).toBeGreaterThan(boardBounds(ACTIVITY).h); // the bank is part of the fitted board
        const stones = tray(scene);
        expect(new Set(stones.map((e) => `${e.pos.x},${e.pos.y}`)).size, a.id).toBe(stones.length);
        for (const e of stones) {
          const r = e.shape.type === "circle" ? e.shape.r : 0;
          const where = `${a.id} ${tier} ${e.id}`;
          // clear of the guide's bubble and the hint and correction panels over the board's lower left
          expect(e.pos.x - r, where).toBeGreaterThan(PIVOT_X);
          expect(e.pos.y - r, where).toBeGreaterThan(SCENE_H);
          expect(e.pos.x + r, where).toBeLessThanOrEqual(board.x + board.w);
          expect(e.pos.y + r, where).toBeLessThanOrEqual(board.y + board.h);
          const aims = (["up", "left"] as const).filter((d) => nearestSnapInDirection(e, scene.snaps, d) === PAN_SNAP_ID);
          expect(aims.length, where).toBeGreaterThan(0);
        }
      }
    }
  });

  it("keeps the legacy whole-side tray under its pan", () => {
    for (const missing of ["left", "right"] as const) {
      const a = makeActivity({ left: 3, op: "+", right: 4 }, 7, missing);
      const scene = buildBalanceScene(a, "concrete");
      const panX = pan(scene).pos.x;
      const xs = tray(scene).map((e) => e.pos.x);
      expect((Math.min(...xs) + Math.max(...xs)) / 2, missing).toBeCloseTo(panX);
      for (const e of tray(scene)) expect(nearestSnapInDirection(e, scene.snaps, "up"), e.id).toBe(PAN_SNAP_ID);
    }
  });
});

describe("an unknown second number of a take-away (Mystery Stone \"8 − ? = 5\")", () => {
  const take = operand({ left: 8, op: "-", right: 3 }, 5, "left", "right");

  it("starts with the first number's stones on the pan, each removable to its tray spot", () => {
    const scene = buildBalanceScene(take, "concrete");
    expect(pan(scene).occupants).toHaveLength(8);
    expect(tray(scene)).toHaveLength(8);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 }); // nothing taken off yet
    for (const e of tray(scene)) expect(e.occupies).toBe(PAN_SNAP_ID);
  });

  it("answers with how many came off: three taken off balances 5", () => {
    for (let v = 0; v <= 8; v++) {
      const scene = buildBalanceScene(take, "pictorial");
      solveTo(scene, take, v);
      expect(pan(scene).occupants).toHaveLength(8 - v);
      expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: v });
      expect(gradeAnswer(take, scene.deriveAnswer(scene)).correct).toBe(v === 3);
    }
  });

  it("puts a stone taken off back on the pan by key or tap (one fewer taken off)", () => {
    const scene = buildBalanceScene(take, "concrete");
    const [stone] = tray(scene);
    tapEntity(scene, stone.id); // taken off
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 1 });
    // the basket is on the board's right and this pan on the left: the arrow that points at it
    expect((["up", "left"] as const).map((d) => nearestSnapInDirection(stone, scene.snaps, d))).toContain(PAN_SNAP_ID);
    moveEntityToSnap(scene, stone.id, PAN_SNAP_ID);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });
  });

  it("misses with one fewer taken off, which the pan can always show", () => {
    expect(keyAndMiss(take)).toEqual([3, 2]);
  });

  it("keeps every stone taken off on the fitted board, in a basket on its right under the seesaw", () => {
    const takes = balanceVariants().filter((a) => a.type === "balance_equation" && asBalance(a).mode === "take");
    expect(takes.length).toBeGreaterThanOrEqual(10); // "s − ? = x" and "x = s − ?", both pans
    expect(new Set(takes.map((a) => a.type === "balance_equation" && a.missing))).toEqual(new Set(["left", "right"]));
    for (const a of takes) {
      if (a.type !== "balance_equation") continue;
      const basket = takeBasket(a);
      if (basket === null) throw new Error(`${a.id}: no basket`);
      // On the right half, clear of the guide's bubble and the hint panels over the board's lower left.
      expect(basket.x, a.id).toBeGreaterThanOrEqual(PIVOT_X);
      expect(basket.y, a.id).toBeGreaterThanOrEqual(SCENE_H);
      for (const tier of ["concrete", "pictorial"] as const) {
        const scene = buildBalanceScene(a, tier);
        // The Stage measures the first layout, where every stone is still on the pan.
        const board = sceneBounds(scene.entities.values(), scene.snaps, boardBounds(a));
        expect(basket.x + basket.w, a.id).toBeLessThanOrEqual(board.x + board.w);
        expect(basket.y + basket.h, a.id).toBeLessThanOrEqual(board.y + board.h);
        solveTo(scene, a, asBalance(a).start); // every stone taken off
        const off = tray(scene);
        expect(new Set(off.map((e) => `${e.pos.x},${e.pos.y}`)).size, a.id).toBe(off.length);
        for (const e of off) {
          const r = e.shape.type === "circle" ? e.shape.r : 0;
          const where = `${a.id} ${tier} ${e.id}`;
          expect(e.occupies, where).toBeNull();
          expect(e.pos.x - r, where).toBeGreaterThanOrEqual(basket.x);
          expect(e.pos.x + r, where).toBeLessThanOrEqual(basket.x + basket.w);
          expect(e.pos.y - r, where).toBeGreaterThanOrEqual(basket.y);
          expect(e.pos.y + r, where).toBeLessThanOrEqual(basket.y + basket.h);
          // and the keyboard can aim it back at the pan
          const aims = (["up", "left", "right", "down"] as const).filter((d) => nearestSnapInDirection(e, scene.snaps, d) === PAN_SNAP_ID);
          expect(aims.length, where).toBeGreaterThan(0);
        }
      }
    }
  });

  it("draws a basket only where stones are taken off, and fits only the seesaw on the legacy board", () => {
    const add = operand({ left: 3, op: "+", right: 5 }, 8, "left", "right");
    expect(takeBasket(add)).toBeNull();
    expect(takeBasket(ACTIVITY)).toBeNull();
    expect(boardBounds(ACTIVITY)).toEqual({ x: 0, y: PIVOT_Y - 82, w: SCENE_W, h: SCENE_H - (PIVOT_Y - 82) });
    // an operand board fits its bank too: the tray's place on a sum, the basket on a take-away
    expect(boardBounds(add).h).toBeGreaterThan(boardBounds(ACTIVITY).h);
    expect(boardBounds(take).h).toBeGreaterThan(boardBounds(ACTIVITY).h);
  });
});

describe("an unknown first number of a take-away (\"? − 3 = 5\")", () => {
  it("has no board: building one is a wiring error (the item is played only as the sentence)", () => {
    const minuend = operand({ left: 8, op: "-", right: 3 }, 5, "left", "left");
    expect(tiersFor(minuend)).toEqual(["abstract"]);
    expect(() => buildBalanceScene(minuend, "concrete")).toThrow(/only as the number sentence/);
  });
});
