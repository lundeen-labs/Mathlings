import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import {
  burst,
  createEmitter,
  stepEmitter,
  LAND_PUFF,
  CELEBRATION,
  MAX_PARTICLES,
  CONFETTI,
} from "./particles";
import { INITIAL_COMPANION, isTransient, reduceCompanion } from "./mood";
import { praiseFor, skinFor, storyFor } from "./story";

const base = { id: "x", skills: [], cpa: "concrete" as const, promptAudio: "a" };

describe("particles", () => {
  it("bursts the requested count at the origin and is deterministic for a seed", () => {
    const a = createEmitter(3);
    const b = createEmitter(3);
    burst(a, 10, 20, LAND_PUFF);
    burst(b, 10, 20, LAND_PUFF);
    expect(a.particles).toHaveLength(LAND_PUFF.count);
    expect(a.particles).toEqual(b.particles);
    for (const p of a.particles) expect(p).toMatchObject({ x: 10, y: 20 });
  });

  it("particles move, fall under gravity, fade out and are culled when their life ends", () => {
    const e = createEmitter(1);
    burst(e, 0, 0, { ...LAND_PUFF, count: 1, angle: 0, spread: 0, speed: [100, 100], life: [100, 100] });
    stepEmitter(e, 20);
    const p = e.particles[0];
    expect(p.x).toBeGreaterThan(0);
    expect(p.vy).toBeGreaterThan(0); // gravity pulls down
    expect(p.life).toBe(80);
    expect(stepEmitter(e, 100)).toBe(0);
    expect(e.particles).toHaveLength(0);
  });

  it("never exceeds the particle cap, however many bursts land at once", () => {
    const e = createEmitter(9);
    for (let i = 0; i < 10; i++) burst(e, 0, 0, CELEBRATION);
    expect(e.particles.length).toBe(MAX_PARTICLES);
  });

  it("confetti uses only the Okabe-Ito accents (no red/green meaning)", () => {
    expect(CONFETTI.every((c) => /^#[0-9A-F]{6}$/i.test(c))).toBe(true);
    expect(CONFETTI).not.toContain("#FF0000");
    expect(CONFETTI).not.toContain("#00FF00");
  });
});

describe("companion mood", () => {
  it("follows the lifecycle: think while hinting, cheer while celebrating, idle otherwise", () => {
    let s = reduceCompanion(INITIAL_COMPANION, { type: "phase", phase: "hinting" });
    expect(s.mood).toBe("think");
    s = reduceCompanion(s, { type: "phase", phase: "celebrating" });
    expect(s.mood).toBe("cheer");
    s = reduceCompanion(s, { type: "phase", phase: "awaitingAttempt" });
    expect(s.mood).toBe("idle");
  });

  it("watches a lifted piece, munches when it lands, shrugs when it goes home, then settles", () => {
    let s = reduceCompanion(INITIAL_COMPANION, { type: "scene", ev: { type: "pickup", entityId: "c" } });
    expect(s.mood).toBe("watch");
    s = reduceCompanion(s, { type: "scene", ev: { type: "drop", entityId: "c", snapId: "cell-0", via: "drag" } });
    expect(s.mood).toBe("munch");
    expect(isTransient(s.mood)).toBe(true);
    const pulse = s.pulse;
    s = reduceCompanion(s, { type: "settle" });
    expect(s.mood).toBe("idle");
    s = reduceCompanion(s, { type: "scene", ev: { type: "drop", entityId: "c", snapId: null, via: "tap" } });
    expect(s.mood).toBe("shrug");
    expect(s.pulse).toBe(pulse + 1);
  });

  it("is not a correctness oracle: a hand reaction never overrides the celebration", () => {
    let s = reduceCompanion(INITIAL_COMPANION, { type: "phase", phase: "celebrating" });
    s = reduceCompanion(s, { type: "scene", ev: { type: "drop", entityId: "c", snapId: "cell-0", via: "drag" } });
    expect(s.mood).toBe("cheer");
  });

  it("settling while a piece is still held keeps watching it", () => {
    let s = reduceCompanion(INITIAL_COMPANION, { type: "scene", ev: { type: "pickup", entityId: "c" } });
    s = reduceCompanion(s, { type: "settle" });
    expect(s.mood).toBe("watch");
  });
});

describe("story framing + process praise", () => {
  const tf: Activity = { ...base, type: "ten_frame_build", target: 7, frames: 1 };
  const one: Activity = { ...base, type: "ten_frame_build", target: 1, frames: 1 };
  const mt: Activity = { ...base, type: "make_ten", addend: 4 };
  const nl: Activity = { ...base, type: "number_line_jump", start: 2, target: 6 };
  const bt: Activity = { ...base, type: "base_ten_compose", value: 34 };
  const bal: Activity = { ...base, type: "balance_equation", left: { op: "+", left: 3, right: 4 }, right: 7, missing: "right" };
  const fr: Activity = { ...base, type: "fact_recall", fact: [8, "-", 3] };
  const cq: Activity = { ...base, type: "compare_quantity", a: 3, b: 5 };

  it("frames every activity kind as a favour that still carries the exact numbers", () => {
    expect(storyFor(tf).ask).toBe("I'm hungry! Put 7 berries in my basket.");
    expect(storyFor(one).ask).toBe("I'm hungry! Put 1 berry in my basket.");
    expect(storyFor(mt).ask).toContain("4 berries are in the basket");
    expect(storyFor(nl).ask).toContain("hop to 6");
    expect(storyFor(bt).ask).toContain("build 34");
    expect(storyFor(fr).ask).toContain("8 minus 3");
    expect(storyFor(cq).ask).toContain("more");
    expect(storyFor(bal).ask).toContain("seesaw");
  });

  it("praises the process with the real numbers, never the child's ability", () => {
    expect(praiseFor(tf, true)).toBe("You put in 7 berries, one at a time!");
    expect(praiseFor(mt, true)).toBe("4 and 6 make 10!");
    expect(praiseFor(bt, true)).toBe("3 tens and 4 ones make 34!");
    expect(praiseFor(bal, true)).toBe("Both sides are 7. It's even!");
    expect(praiseFor(fr, true)).toBe("8 - 3 = 5!");
    expect(praiseFor(nl, false)).toBe("You kept trying! You hopped me to 6!");
    for (const a of [tf, mt, nl, bt, bal, fr, cq]) {
      expect(praiseFor(a, true)).not.toMatch(/smart|clever|genius|natural/i);
    }
  });

  it("skins each scene kind as its story object", () => {
    expect(skinFor(tf, "counter")).toBe("berry");
    expect(skinFor(bt, "rod")).toBe("tower");
    expect(skinFor(bt, "unit")).toBe("block");
    expect(skinFor(nl, "marker")).toBe("frog");
    expect(skinFor(bal, "weight")).toBe("stone");
  });
});
