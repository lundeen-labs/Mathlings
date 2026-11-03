import { afterEach, describe, expect, it, vi } from "vitest";
import { masterVolume, onMasterVolume, setMasterVolume, stepVolume, VOLUME_STEPS } from "./volume";

describe("master volume", () => {
  afterEach(() => setMasterVolume(0.6)); // leave the module at its default for other tests

  it("clamps to 0..1 and treats a non-number as silent", () => {
    setMasterVolume(1.7); // too loud
    expect(masterVolume()).toBe(1); // capped at full
    setMasterVolume(-0.2); // below silent
    expect(masterVolume()).toBe(0); // floored at silent
    setMasterVolume(Number.NaN); // garbage
    expect(masterVolume()).toBe(0); // silent, never NaN
  });

  it("tells listeners about each change until they stop listening", () => {
    const heard = vi.fn(); // a stand-in for the sprite player
    const stop = onMasterVolume(heard); // start listening
    setMasterVolume(0.4); // one change
    expect(heard).toHaveBeenCalledWith(0.4); // heard it
    stop(); // stop listening
    setMasterVolume(0.8); // another change
    expect(heard).toHaveBeenCalledTimes(1); // not heard
  });

  it("steps one fifth at a time and stays inside 20%..100%", () => {
    expect(stepVolume(0.6, 1)).toBe(0.8); // louder
    expect(stepVolume(0.6, -1)).toBe(0.4); // quieter
    expect(stepVolume(1, 1)).toBe(1); // already full
    expect(stepVolume(0.2, -1)).toBe(0.2); // already quietest
    expect(stepVolume(0.55, 1)).toBe(0.8); // a saved in-between value snaps to its nearest step first
    expect(VOLUME_STEPS).toEqual([0.2, 0.4, 0.6, 0.8, 1]); // the five bars
  });
});
