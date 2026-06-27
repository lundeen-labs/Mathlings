import { describe, it, expect } from "vitest";
import {
  makeSpring,
  stepSpring,
  snapTo,
  hop,
  tilt,
  successBurst,
  type JuiceConfig,
} from "./tween";

const motion: JuiceConfig = { reducedMotion: false };
const reduced: JuiceConfig = { reducedMotion: true };

describe("stepSpring", () => {
  it("converges to the target over many steps", () => {
    let s = makeSpring(0);
    s = { ...s, target: 100 };
    for (let i = 0; i < 1000; i++) s = stepSpring(s, 16);
    expect(s.value).toBeCloseTo(100, 1);
    expect(s.velocity).toBeCloseTo(0, 1);
  });

  it("a settled spring stays at target", () => {
    let s = makeSpring(50);
    s = { ...s, target: 50 };
    s = stepSpring(s, 16);
    expect(s.value).toBeCloseTo(50, 5);
  });
});

describe("animations honor the reduced-motion gate", () => {
  it("snapTo: reducedMotion → done immediately at the exact target", () => {
    const entity = { pos: { x: 0, y: 0 } };
    const anim = snapTo(entity, { x: 80, y: 40 }, reduced);
    anim.step(16);
    expect(anim.done).toBe(true);
    expect(entity.pos).toEqual({ x: 80, y: 40 });
  });

  it("snapTo: with motion it animates toward the target across steps", () => {
    const entity = { pos: { x: 0, y: 0 } };
    const anim = snapTo(entity, { x: 100, y: 0 }, motion);
    anim.step(16);
    // partway there, not yet done
    expect(entity.pos.x).toBeGreaterThan(0);
    expect(entity.pos.x).toBeLessThan(100);
    for (let i = 0; i < 1000; i++) anim.step(16);
    expect(anim.done).toBe(true);
    expect(entity.pos.x).toBeCloseTo(100, 1);
  });

  it("hop: reducedMotion → done immediately, entity left at its start", () => {
    const entity = { pos: { x: 10, y: 20 } };
    const anim = hop(entity, 50, reduced);
    anim.step(16);
    expect(anim.done).toBe(true);
    expect(entity.pos).toEqual({ x: 10, y: 20 });
  });

  it("tilt: reducedMotion → done immediately at the exact target angle", () => {
    let angle = 0;
    const anim = tilt((a) => (angle = a), 0.5, reduced);
    anim.step(16);
    expect(anim.done).toBe(true);
    expect(angle).toBe(0.5);
  });

  it("tilt: with motion it eases to the target angle", () => {
    let angle = 0;
    const anim = tilt((a) => (angle = a), 1, motion);
    for (let i = 0; i < 1000; i++) anim.step(16);
    expect(anim.done).toBe(true);
    expect(angle).toBeCloseTo(1, 2);
  });
});

describe("successBurst — calm gate", () => {
  it("calm → immediately done (no particles)", () => {
    const anim = successBurst({ x: 0, y: 0 }, { reducedMotion: false, calm: true });
    expect(anim.done).toBe(true);
  });

  it("reducedMotion → immediately done", () => {
    const anim = successBurst({ x: 0, y: 0 }, { reducedMotion: true });
    expect(anim.done).toBe(true);
  });

  it("full motion → runs then settles done", () => {
    const anim = successBurst({ x: 0, y: 0 }, motion);
    expect(anim.done).toBe(false);
    for (let i = 0; i < 1000; i++) anim.step(16);
    expect(anim.done).toBe(true);
  });
});
