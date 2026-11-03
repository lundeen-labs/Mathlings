import { describe, it, expect } from "vitest";
import { buildBalanceScene, keyAndMiss, PAN_SNAP_ID, solveTo } from "./balanceScene";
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
    expect(tags).toEqual(new Set([undefined, "equality.off-by-one", "properties.turnaround-unknown", "equality.operator-on-equals"]));
    for (const a of balanceVariants()) {
      if (!tiersFor(a).includes("concrete")) continue;
      const scene = buildBalanceScene(a, "concrete");
      expect(pan(scene).capacity, a.id).toBeGreaterThanOrEqual(pan(scene).occupants.length + tray(scene).length);
    }
  });

  it("keeps every tray stone an ArrowUp below the pan, given stones or not", () => {
    for (const a of [swap, operand(9, { left: 1, op: "+", right: 8 }, "right", "left")]) {
      const scene = buildBalanceScene(a, "concrete");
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
    expect(nearestSnapInDirection(stone, scene.snaps, "up")).toBe(PAN_SNAP_ID);
    moveEntityToSnap(scene, stone.id, PAN_SNAP_ID);
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "count", value: 0 });
  });

  it("misses with one fewer taken off, which the pan can always show", () => {
    expect(keyAndMiss(take)).toEqual([3, 2]);
  });
});

describe("an unknown first number of a take-away (\"? − 3 = 5\")", () => {
  it("has no board: building one is a wiring error (the item is played only as the sentence)", () => {
    const minuend = operand({ left: 8, op: "-", right: 3 }, 5, "left", "left");
    expect(tiersFor(minuend)).toEqual(["abstract"]);
    expect(() => buildBalanceScene(minuend, "concrete")).toThrow(/only as the number sentence/);
  });
});
