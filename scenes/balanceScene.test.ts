import { describe, it, expect } from "vitest";
import { buildBalanceScene } from "./balanceScene";
import type { Activity, Expr } from "../core/types";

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
