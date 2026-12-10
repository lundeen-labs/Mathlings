import { describe, it, expect } from "vitest";
import { playRecipe } from "./synth";
import { sfxFor } from "./recipes";
import { compilePlan, oscillatorCount } from "./plan";
import type { Recipe } from "./types";

/*
 * A recording stand-in for the parts of Web Audio the synth uses (happy-dom has no AudioContext): every node keeps
 * its connections, every parameter its scheduled calls, every source its start and stop.
 */
class Param {
  value: number;
  readonly calls: { fn: string; value: number; time: number }[] = [];
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime(value: number, time: number) {
    this.calls.push({ fn: "set", value, time });
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.calls.push({ fn: "linear", value, time });
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    if (value <= 0) throw new RangeError("exponential ramp to a non-positive value");
    this.calls.push({ fn: "exp", value, time });
  }
  cancelScheduledValues(time: number) {
    this.calls.push({ fn: "cancel", value: 0, time });
  }
}

class Node {
  readonly outputs: (Node | Param)[] = [];
  disconnects = 0;
  constructor(readonly kind: string, ctx: Ctx) {
    ctx.nodes.push(this);
  }
  connect<T extends Node | Param>(to: T): T {
    this.outputs.push(to);
    return to;
  }
  disconnect() {
    this.disconnects += 1;
    this.outputs.length = 0;
  }
}

class Source extends Node {
  started: number | null = null;
  stops: number[] = [];
  onended: (() => void) | null = null;
  start(when = 0) {
    this.started = when;
  }
  stop(when = 0) {
    this.stops.push(when);
  }
}

class Osc extends Source {
  type = "sine";
  readonly frequency = new Param(440);
  readonly detune = new Param(0);
}
class BufferSource extends Source {
  buffer: { duration: number } | null = null;
}
class Gain extends Node {
  readonly gain = new Param(1);
}
class Filter extends Node {
  type = "lowpass";
  readonly frequency = new Param(350);
  readonly Q = new Param(1);
}
class Panner extends Node {
  readonly pan = new Param(0);
}

class Ctx {
  readonly nodes: Node[] = [];
  readonly buffers: { length: number; sampleRate: number }[] = [];
  currentTime = 1;
  sampleRate = 48000;
  readonly destination = new Node("destination", this);
  createOscillator() {
    return new Osc("osc", this);
  }
  createBufferSource() {
    return new BufferSource("buffer", this);
  }
  createGain() {
    return new Gain("gain", this);
  }
  createBiquadFilter() {
    return new Filter("filter", this);
  }
  createStereoPanner() {
    return new Panner("panner", this);
  }
  createBuffer(_channels: number, length: number, sampleRate: number) {
    const data = new Float32Array(length);
    const b = { length, sampleRate, duration: length / sampleRate, getChannelData: () => data };
    this.buffers.push(b);
    return b;
  }
  all<T extends Node>(kind: string): T[] {
    return this.nodes.filter((n) => n.kind === kind) as T[];
  }
}

const play = (ctx: Ctx, recipe: Recipe, when = 2, cues = {}) =>
  playRecipe(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, recipe, when, cues);

const correct = sfxFor("correct", { land: "reef", calm: false, variant: 0 })!; // glass: partials and a shared vibrato

describe("playRecipe (the Web Audio renderer)", () => {
  it("starts one oscillator per partial plus one shared LFO per layer, as the plan counts them", () => {
    const ctx = new Ctx();
    play(ctx, correct);
    expect(ctx.all("osc")).toHaveLength(oscillatorCount(compilePlan(correct)));
    expect(ctx.all("osc").length).toBeLessThanOrEqual(16);
  });

  it("schedules every source's start and stop at or after the start time, and every envelope from 0", () => {
    const ctx = new Ctx();
    const travel = sfxFor("travel", { land: "jungle", calm: false, variant: 0 })!;
    play(ctx, travel, 2);
    const sources = [...ctx.all<Source>("osc"), ...ctx.all<Source>("buffer")];
    expect(sources.length).toBeGreaterThan(0);
    for (const s of sources) {
      expect(s.started).toBeGreaterThanOrEqual(2);
      expect(s.stops).toHaveLength(1);
      expect(s.stops[0]).toBeGreaterThan(s.started ?? 0);
      expect(s.stops[0]).toBeLessThanOrEqual(2 + travel.lengthSec + 0.01);
    }
    for (const g of ctx.all<Gain>("gain")) {
      if (g.gain.calls.length === 0) continue; // the bus and the LFO depths hold still
      expect(g.gain.calls[0]).toMatchObject({ fn: "set", value: 0 });
      expect(g.gain.calls[g.gain.calls.length - 1]).toMatchObject({ fn: "linear", value: 0 });
    }
  });

  it("routes through the whole-recipe low-pass and the panner into the output", () => {
    const ctx = new Ctx();
    const snap = sfxFor("snap", { land: "jungle", calm: false, variant: 0, count: 3, pan: -0.3 })!;
    play(ctx, snap);
    const panner = ctx.all<Panner>("panner")[0];
    expect(panner.pan.value).toBe(-0.3);
    expect(panner.outputs).toContain(ctx.destination);
    const filters = ctx.all<Filter>("filter");
    const tone = filters.find((f) => f.outputs.includes(panner as never));
    expect(tone?.type).toBe("lowpass");
    expect(tone?.frequency.value).toBe(snap.lowpassHz);
    expect(tone?.Q.value).toBeCloseTo(-3.01, 2); // Butterworth, in Web Audio's dB
  });

  it("gives a band-pass its linear Q and a sweeping filter an exponential ramp", () => {
    const ctx = new Ctx();
    const pickup = sfxFor("pickup", { land: "jungle", calm: false, variant: 0 })!;
    play(ctx, pickup);
    const band = ctx.all<Filter>("filter").find((f) => f.type === "bandpass");
    expect(band?.Q.value).toBe(1.4);
    expect(band?.frequency.calls.map((c) => c.fn)).toEqual(["set", "exp"]);
  });

  it("makes each colour of noise once per context and reuses it", () => {
    const ctx = new Ctx();
    const tap = sfxFor("tap", { land: "jungle", calm: false, variant: 0 })!;
    play(ctx, tap);
    play(ctx, tap);
    expect(ctx.buffers).toHaveLength(1);
  });

  it("disconnects every node once every source has ended", () => {
    const ctx = new Ctx();
    play(ctx, correct);
    const sources = [...ctx.all<Source>("osc"), ...ctx.all<Source>("buffer")];
    for (const s of sources.slice(0, -1)) s.onended?.();
    expect(ctx.nodes.filter((n) => n.kind !== "destination").every((n) => n.disconnects === 0)).toBe(true);
    sources[sources.length - 1].onended?.();
    expect(ctx.nodes.filter((n) => n.kind !== "destination").every((n) => n.disconnects === 1)).toBe(true);
  });

  it("stops early with a 20 ms fade, never a click", () => {
    const ctx = new Ctx();
    const handle = play(ctx, correct, 2);
    handle.stop(2.1);
    const bus = ctx.all<Gain>("gain")[0];
    expect(bus.gain.calls.slice(-1)[0]).toEqual({ fn: "linear", value: 0, time: 2.12 });
    for (const s of ctx.all<Source>("osc")) expect(s.stops[s.stops.length - 1]).toBeCloseTo(2.125, 6);
    expect(handle.endsAt).toBeCloseTo(2.125, 6);
    handle.stop(2.2); // a second stop does nothing
    expect(bus.gain.calls.filter((c) => c.fn === "cancel")).toHaveLength(1);
  });

  it("plays a land's cue buffer when it is decoded, and skips it when it is not", () => {
    const ctx = new Ctx();
    const reward = sfxFor("reward", { land: "reef", calm: false, variant: 0 })!;
    const cue = { duration: 3.2 } as unknown as AudioBuffer;
    const handle = play(ctx, reward, 2, { reward: cue });
    const src = ctx.all<BufferSource>("buffer")[0];
    expect(src.buffer).toBe(cue);
    expect(src.started).toBe(2);
    expect(handle.endsAt).toBeCloseTo(2 + 3.5, 6); // the recipe's length covers the cue

    const empty = new Ctx();
    const none = play(empty, reward, 2, {});
    expect(empty.all("buffer")).toHaveLength(0);
    expect(empty.nodes.filter((n) => n.kind !== "destination").every((n) => n.disconnects === 1)).toBe(true); // nothing left behind
    expect(none.endsAt).toBeCloseTo(2 + 3.5, 6);
  });
});
