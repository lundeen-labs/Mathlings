import { describe, it, expect } from "vitest";
import { largestStep, weldLoop } from "./weld";

const RATE = 24000;

/** A soft chord whose partials repeat every `period` frames (a cyclic loop), sampled from frame `from`. */
function cyclicSignal(length: number, period: number, from = 0): Float32Array {
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const phase = (2 * Math.PI * (i + from)) / period;
    out[i] = 0.3 * Math.sin(37 * phase) + 0.2 * Math.sin(55 * phase + 1) + 0.1 * Math.sin(83 * phase + 2);
  }
  return out;
}

function rms(samples: Float32Array, from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / (to - from));
}

/** The step a looping source makes as it wraps from the loop's last frame back to its first. */
function seamStep(samples: Float32Array, loopStart: number, loopFrames: number): number {
  return Math.abs(samples[loopStart] - samples[loopStart + loopFrames - 1]);
}

describe("weldLoop", () => {
  it("makes a seam that does not line up continuous: the wrap is no bigger than a step inside the loop", () => {
    // A sine that does NOT complete whole cycles in the loop, with margins that carry the sine on: a raw jump.
    const margin = 1200;
    const loopFrames = 9600;
    const samples = new Float32Array(loopFrames + 2 * margin);
    for (let i = 0; i < samples.length; i++) samples[i] = 0.5 * Math.sin((2 * Math.PI * 441.3 * i) / RATE);
    const inBody = largestStep(samples, margin + 1, margin + loopFrames);
    expect(seamStep(samples, margin, loopFrames)).toBeGreaterThan(inBody); // the click before welding
    expect(weldLoop(samples, margin, loopFrames, 240)).toBe(240);
    expect(seamStep(samples, margin, loopFrames)).toBeLessThanOrEqual(inBody * 1.0001);
  });

  it("removes a codec's start-up offset: a cyclic render shifted by 1056 frames still wraps smoothly", () => {
    const loopFrames = 12000;
    const margin = 1200;
    // The decoder delivered the file 1056 frames late, so the loop points no longer sit on the cycle's edges.
    const samples = cyclicSignal(loopFrames + 2 * margin, loopFrames, 1056);
    weldLoop(samples, margin, loopFrames, 240);
    expect(seamStep(samples, margin, loopFrames)).toBeLessThanOrEqual(largestStep(samples, margin + 1, margin + loopFrames) * 1.0001);
  });

  it("does not swell the level at the seam: an equal-gain crossfade of near-identical signals (critique M8)", () => {
    const loopFrames = 12000;
    const margin = 2400;
    const samples = cyclicSignal(loopFrames + 2 * margin, loopFrames, 0);
    for (let i = 0; i < samples.length; i++) samples[i] += 0.002 * Math.sin(i * 0.37); // a slight difference between cycles
    const original = samples.slice();
    const before = rms(original, margin, margin + 240); // the head's level before the weld
    weldLoop(samples, margin, loopFrames, 240);
    const dB = 20 * Math.log10(rms(samples, margin, margin + 240) / before);
    expect(Math.abs(dB)).toBeLessThan(0.1); // the weld keeps the level
    // The same crossfade with equal-power weights swells: the reason the weld is linear.
    const power = original.slice();
    for (let k = 0; k < 240; k++) {
      const t = k / 240;
      power[margin + k] = Math.cos((t * Math.PI) / 2) * original[margin + loopFrames + k] + Math.sin((t * Math.PI) / 2) * original[margin + k];
    }
    const middle = (a: Float32Array) => rms(a, margin + 80, margin + 160);
    expect(20 * Math.log10(middle(power) / middle(original))).toBeGreaterThan(2.5);
  });

  it("welds nothing when the file has no margin after the loop, and never reads past the end", () => {
    const samples = new Float32Array(1000).fill(0.25);
    expect(weldLoop(samples, 0, 1000, 240)).toBe(0);
    expect(weldLoop(samples, 0, 900, 240)).toBe(100); // only the 100 frames that exist
  });
});
