import { describe, expect, it } from "vitest";
import { type Clip, ease, layer, quantise, sampleClip, sampleTrack, STEP_MS, toTransform } from "./clip";
import { k } from "./moves";
import { BLINK_GAPS_MS, BLINK_MS, blinkAt, CharacterPlayer, GESTURE_EVERY_MS, GESTURE_FIRST_MS } from "./player";
import { type Rig, STATE_DURATION_MS } from "./types";

const still: Clip = { duration: 2000, loop: true, parts: {} };

function testRig(): Rig {
  const one = (duration: number): Clip => ({
    duration,
    parts: { arm: { r: [k(0, 0), k(duration / 2, 90, "inOut"), k(duration, 0, "inOut")] } },
    pose: duration / 2,
  });
  return {
    id: "newton",
    viewBox: "0 0 200 200",
    Art: () => null,
    face: { eyes: "open", mouth: "smile" },
    gesture: { duration: 1000, parts: { arm: { r: [k(0, 0), k(500, 20), k(1000, 0)] } } },
    base: { prop: { o: 0 } },
    clips: {
      idle: { duration: 2000, loop: true, parts: { body: { sy: [k(0, 1), k(1000, 1.1, "inOut"), k(2000, 1, "inOut")] } } },
      welcome: one(STATE_DURATION_MS.welcome),
      demonstrate: one(STATE_DURATION_MS.demonstrate),
      celebrate1: one(STATE_DURATION_MS.celebrate1),
      celebrate2: one(STATE_DURATION_MS.celebrate2),
      celebrate3: { ...one(STATE_DURATION_MS.celebrate3), confetti: true },
      encourage: one(STATE_DURATION_MS.encourage),
      hint: one(STATE_DURATION_MS.hint),
      support: one(STATE_DURATION_MS.support),
      attention: one(STATE_DURATION_MS.attention),
    },
  };
}

describe("easing and sampling", () => {
  it("every ease starts at 0 and ends at 1", () => {
    for (const e of ["linear", "in", "out", "inOut", "back", "elastic", "bounce"] as const) {
      expect(ease(e, 0)).toBeCloseTo(0, 6);
      expect(ease(e, 1)).toBeCloseTo(1, 6);
    }
    expect(ease("back", 0.8)).toBeGreaterThan(1); // the overshoot that makes it bouncy
  });

  it("holds the ends and interpolates between keys", () => {
    const track = [k(100, 0), k(200, 10)];
    expect(sampleTrack(track, 0)).toBe(0);
    expect(sampleTrack(track, 150)).toBe(5);
    expect(sampleTrack(track, 900)).toBe(10);
  });

  it("wraps a looping clip and clamps a one-shot clip", () => {
    const loop: Clip = { duration: 1000, loop: true, parts: { a: { x: [k(0, 0), k(1000, 10)] } } };
    expect(sampleClip(loop, 1250).a?.x).toBeCloseTo(2.5);
    const once: Clip = { ...loop, loop: false };
    expect(sampleClip(once, 1250).a?.x).toBe(10);
  });

  it("starts hidden props from the base pose and lets a clip animate them", () => {
    const shows: Clip = { duration: 100, parts: { prop: { o: [k(0, 0), k(100, 1)] } } };
    expect(sampleClip(still, 0, { prop: { o: 0 } }).prop?.o).toBe(0);
    expect(sampleClip(shows, 100, { prop: { o: 0 } }).prop?.o).toBe(1);
  });

  it("layers a gesture: offsets add, scales multiply, opacity is replaced", () => {
    const base = { a: { x: 2, y: 0, r: 10, sx: 2, sy: 1, o: 0 } };
    const over: Clip = { duration: 10, parts: { a: { x: [k(0, 3)], r: [k(0, 5)], sx: [k(0, 0.5)], o: [k(0, 1)] } } };
    expect(layer(base, over, 0).a).toEqual({ x: 5, y: 0, r: 15, sx: 1, sy: 1, o: 1 });
  });

  it("quantises to whole 1/60 s steps", () => {
    expect(quantise(0)).toBe(0);
    expect(quantise(STEP_MS * 3 + 1)).toBeCloseTo(STEP_MS * 3);
    expect(quantise(STEP_MS * 3 - 0.01)).toBeCloseTo(STEP_MS * 2);
  });

  it("writes a rotate-and-scale-about-pivot transform", () => {
    expect(toTransform({ x: 1, y: 2, r: 30, sx: 1, sy: 0.5, o: 1 }, 10, 20)).toBe("translate(11 22) rotate(30) scale(1 0.5) translate(-10 -20)");
  });
});

describe("CharacterPlayer", () => {
  it("is deterministic: the same clock readings give the same frames, however often it is stepped", () => {
    const a = new CharacterPlayer(testRig(), 0);
    const b = new CharacterPlayer(testRig(), 0);
    a.play("hint", 0);
    b.play("hint", 0);
    for (let t = 0; t <= 1200; t += 7) a.tick(t, false); // jittery paints
    for (let t = 0; t <= 1200; t += 400) b.tick(t, false); // sparse paints
    expect(a.tick(1200, false).frame).toEqual(b.tick(1200, false).frame);
  });

  it("samples only on fixed steps, so readings inside one step give one frame", () => {
    const p = new CharacterPlayer(testRig(), 0);
    p.play("welcome", 0);
    const x = p.tick(STEP_MS * 10 + 1, false).frame;
    const y = p.tick(STEP_MS * 11 - 1, false).frame;
    expect(x.pose).toEqual(y.pose);
    expect(x.t).toBe(y.t);
  });

  it("ends each state at exactly its spec duration and returns to idle once", () => {
    for (const [state, ms] of Object.entries(STATE_DURATION_MS) as [keyof typeof STATE_DURATION_MS, number][]) {
      const p = new CharacterPlayer(testRig(), 0);
      p.play(state, 100);
      expect(p.tick(100 + ms - 1, false).ended).toBeNull();
      const end = p.tick(100 + ms, false);
      expect(end.ended).toBe(state);
      expect(p.current).toBe("idle");
      expect(p.tick(100 + ms + 50, false).ended).toBeNull();
    }
  });

  it("breathes in a 2 s loop while idle", () => {
    const p = new CharacterPlayer(testRig(), 0);
    expect(p.tick(1000, false).frame.pose.body?.sy).toBeCloseTo(1.1, 2);
    expect(p.tick(2000, false).frame.pose.body?.sy).toBeCloseTo(1, 5);
    expect(p.tick(3000, false).frame.pose.body?.sy).toBeCloseTo(1.1, 2);
  });

  it("plays the personality gesture occasionally while idle, on a fixed schedule", () => {
    const p = new CharacterPlayer(testRig(), 0);
    expect(p.tick(GESTURE_FIRST_MS - 100, false).frame.pose.arm).toBeUndefined();
    expect(p.tick(GESTURE_FIRST_MS + 500, false).frame.pose.arm?.r).toBeCloseTo(20, 0);
    expect(p.tick(GESTURE_FIRST_MS + 2000, false).frame.pose.arm).toBeUndefined();
    expect(p.tick(GESTURE_FIRST_MS + GESTURE_EVERY_MS + 500, false).frame.pose.arm?.r).toBeCloseTo(20, 0);
  });

  it("blinks every 3 to 4 seconds", () => {
    const blinks: number[] = [];
    let wasShut = false;
    for (let t = 0; t < 30_000; t += 10) {
      const shut = blinkAt(t) > 0.5;
      if (shut && !wasShut) blinks.push(t);
      wasShut = shut;
    }
    const gaps = blinks.slice(1).map((t, i) => t - (blinks[i] as number));
    expect(gaps.length).toBeGreaterThan(5);
    for (const gap of gaps) {
      expect(gap).toBeGreaterThanOrEqual(3000);
      expect(gap).toBeLessThanOrEqual(4000);
    }
    expect(Math.min(...BLINK_GAPS_MS)).toBeGreaterThan(BLINK_MS);
  });

  it("under reduced motion holds one still pose per state, with only the blink changing", () => {
    const p = new CharacterPlayer(testRig(), 0);
    p.play("support", 0);
    const poses = [100, 900, 2000, 3500].map((t) => p.tick(t, true).frame);
    for (const f of poses) {
      expect(f.pose).toEqual(poses[0]?.pose);
      expect(f.pose.arm?.r).toBeCloseTo(90);
    }
    expect(p.tick(4000, true).ended).toBe("support");
    // Idle stands still too, but the blink keeps going.
    const idleA = p.tick(4100, true).frame;
    const idleB = p.tick(5300, true).frame;
    expect(idleA.pose).toEqual(idleB.pose);
    expect(idleA.pose.body?.sy).toBe(1);
    const blinkTimes = Array.from({ length: 400 }, (_, i) => p.tick(5000 + i * 10, true).frame.blink);
    expect(Math.max(...blinkTimes)).toBeGreaterThan(0.5);
  });

  it("throws confetti only in the level 3 celebration, and holds it still under reduced motion", () => {
    const p = new CharacterPlayer(testRig(), 0);
    p.play("celebrate2", 0);
    expect(p.tick(500, false).frame.confetti).toBe(false);
    p.play("celebrate3", 1000);
    const a = p.tick(1300, false).frame;
    const b = p.tick(1900, false).frame;
    expect(a.confetti).toBe(true);
    expect(a.pose.cf0).not.toEqual(b.pose.cf0);
    const s1 = p.tick(1300, true).frame.pose.cf3;
    const s2 = p.tick(2500, true).frame.pose.cf3;
    expect(s1).toEqual(s2);
  });

  it("keeps base-hidden props hidden in every idle frame", () => {
    const p = new CharacterPlayer(testRig(), 0);
    expect(p.tick(700, false).frame.pose.prop?.o).toBe(0);
    expect(p.tick(700, true).frame.pose.prop?.o).toBe(0);
  });
});
