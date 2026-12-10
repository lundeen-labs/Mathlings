import { describe, it, expect } from "vitest";
import { asContext, FakeAudioContext, type FakeBiquad, type FakeCompressor, type FakeGain, type FakeNode } from "./fakeAudio";
import { Mixer, MUSIC_HIGHPASS_HZ } from "./mixer";
import { compressorMakeupDb, dbToGain, DUCK_ATTACK_TC, DUCK_HOLD_S, sceneMix } from "./mixMath";

function setup(trim = 0) {
  const fake = new FakeAudioContext();
  const mixer = new Mixer(asContext(fake), trim);
  return { fake, mixer, m: mixer as unknown as Record<string, FakeGain & FakeBiquad> };
}

/** Follow a node's first output until the destination; returns the kinds passed through. */
function pathFrom(node: FakeNode): string[] {
  const kinds: string[] = [];
  let at: FakeNode | undefined = node;
  while (at) {
    kinds.push(at.kind);
    at = at.outputs[0];
  }
  return kinds;
}

describe("the mixer's graph (spec 2.1)", () => {
  it("routes music, ambience, effects and the name clip into one master, a limiter and the speakers", () => {
    const { fake, mixer } = setup();
    expect(pathFrom(mixer.music as unknown as FakeNode)).toEqual(["gain", "gain", "biquad", "biquad", "gain", "compressor", "gain", "destination"]);
    expect(pathFrom(mixer.ambience as unknown as FakeNode)).toEqual(["gain", "gain", "biquad", "gain", "compressor", "gain", "destination"]);
    expect(pathFrom(mixer.touch as unknown as FakeNode)).toEqual(["gain", "gain", "gain", "compressor", "gain", "destination"]);
    expect(pathFrom(mixer.tonal as unknown as FakeNode)).toEqual(["gain", "gain", "gain", "compressor", "gain", "destination"]);
    expect(pathFrom(mixer.voice as unknown as FakeNode)).toEqual(["gain", "gain", "compressor", "gain", "destination"]);
    const [limiter] = fake.all<FakeCompressor>("compressor");
    expect([limiter.threshold.value, limiter.knee.value, limiter.ratio.value]).toEqual([-3, 0, 20]);
    const compensation = limiter.outputs[0] as FakeGain;
    expect(compensation.gain.value).toBeCloseTo(dbToGain(-compressorMakeupDb()), 9); // the make-up gain undone (critique M9)
  });

  it("sets the music bus to level x screen trim x narration trim, and ambience follows the music level", () => {
    const { mixer } = setup(-3);
    mixer.setLevels({ music: 0.6, effects: 0.8 });
    mixer.setScene(sceneMix("activity", { calm: false }), "activity");
    expect(mixer.musicGain()).toBeCloseTo(0.6 * dbToGain(-6 - 3), 9);
    expect(mixer.ambienceGain()).toBeCloseTo(0.6 * dbToGain(-6 - 3), 9);
    expect(mixer.effectsGain()).toBeCloseTo(0.8 * dbToGain(-3), 9);
    mixer.setLevels({ music: 0, effects: 0.8 }); // music off: ambience off too, effects stay
    expect(mixer.musicGain()).toBe(0);
    expect(mixer.ambienceGain()).toBe(0);
    expect(mixer.effectsGain()).toBeGreaterThan(0);
  });

  it("plays no music where the screen has none, and only effects for the grown-ups", () => {
    const { mixer } = setup();
    mixer.setLevels({ music: 1, effects: 1 });
    mixer.setScene(sceneMix("quiet", { calm: false }), "quiet");
    expect(mixer.musicGain()).toBe(0);
    expect(mixer.ambienceGain()).toBe(0);
    expect(mixer.effectsGain()).toBe(1);
  });

  it("high-passes the bed at 150 Hz under an activity and opens it again on the maps (critique M12)", () => {
    const { mixer, m } = setup();
    expect(m.musicLow.type).toBe("highpass");
    mixer.setScene(sceneMix("activity", { calm: false }), "activity");
    expect(m.musicLow.frequency.value).toBe(MUSIC_HIGHPASS_HZ.activity);
    mixer.setScene(sceneMix("land", { calm: false }), "land");
    expect(m.musicLow.frequency.value).toBe(MUSIC_HIGHPASS_HZ.open);
  });

  it("low-passes the ambience in reading activities (critique H5)", () => {
    const { mixer, m } = setup();
    mixer.setScene(sceneMix("reading", { calm: false }), "reading");
    expect(m.ambTone.frequency.value).toBe(2500);
    mixer.setScene(sceneMix("land", { calm: false }), "land");
    expect(m.ambTone.frequency.value).toBe(20000);
  });

  it("fades the bed after 3 idle minutes, everything after 8, and brings it back", () => {
    const { mixer } = setup();
    mixer.setLevels({ music: 1, effects: 1 });
    mixer.setScene(sceneMix("land", { calm: false }), "land");
    mixer.setIdle("bedOff");
    expect(mixer.musicGain()).toBe(0);
    expect(mixer.ambienceGain()).toBeGreaterThan(0);
    mixer.setIdle("allOff");
    expect(mixer.ambienceGain()).toBe(0);
    mixer.setIdle("active");
    expect(mixer.musicGain()).toBe(1);
  });
});

describe("the duck under a voice (spec 1.5)", () => {
  it("ducks music 12 dB with a 2 kHz pocket and ambience 10 dB on a land page, at once, with the attack time", () => {
    const { fake, mixer, m } = setup();
    mixer.setScene(sceneMix("land", { calm: false }), "land");
    fake.currentTime = 10;
    mixer.duck(true, false);
    expect(m.musicDuck.gain.value).toBeCloseTo(dbToGain(-12), 9);
    expect(m.pocket.gain.value).toBe(-3);
    expect(m.ambDuck.gain.value).toBeCloseTo(dbToGain(-10), 9);
    const attack = m.musicDuck.gain.events.at(-1);
    expect(attack).toMatchObject({ kind: "target", time: 10, timeConstant: DUCK_ATTACK_TC });
  });

  it("ducks effects only once the line starts, so the sound it waited for is not ducked (critique H3)", () => {
    const { fake, mixer, m } = setup();
    mixer.setScene(sceneMix("activity", { calm: false }), "activity");
    fake.currentTime = 5;
    mixer.duck(true, false, 0.3);
    expect(m.tonal.gain.events.at(-1)).toMatchObject({ kind: "target", time: 5.3, value: dbToGain(-14) });
    expect(m.touch.gain.events.at(-1)).toMatchObject({ kind: "target", time: 5.3, value: dbToGain(-8) });
    expect(m.musicDuck.gain.value).toBeCloseTo(dbToGain(-9), 9); // activities: a shallower, steadier duck (critique M12)
  });

  it("holds 300 ms after the line, then releases with the screen's release time", () => {
    const { fake, mixer, m } = setup();
    mixer.setScene(sceneMix("activity", { calm: false }), "activity");
    mixer.duck(true, false);
    fake.currentTime = 2;
    mixer.duck(false, false);
    const release = m.musicDuck.gain.events.at(-1);
    expect(release).toMatchObject({ kind: "target", value: 1, time: 2 + DUCK_HOLD_S, timeConstant: 0.5 });
    expect(mixer.isDucked()).toBe(false);
  });

  it("ducks 4 dB deeper while the device's own voice speaks (critique M1)", () => {
    const { mixer, m } = setup();
    mixer.setScene(sceneMix("land", { calm: false }), "land");
    mixer.duck(true, true);
    expect(m.musicDuck.gain.value).toBeCloseTo(dbToGain(-16), 9);
  });

  it("steps the music 6 dB aside for a cue, on top of a voice's duck", () => {
    const { mixer, m } = setup();
    mixer.setScene(sceneMix("land", { calm: false }), "land");
    mixer.cueDuck(true);
    expect(m.musicDuck.gain.value).toBeCloseTo(dbToGain(-6), 9);
    mixer.duck(true, false);
    expect(m.musicDuck.gain.value).toBeCloseTo(dbToGain(-18), 9);
    mixer.cueDuck(false);
    expect(m.musicDuck.gain.value).toBeCloseTo(dbToGain(-12), 9);
  });

  it("follows the master volume and its fades", () => {
    const { mixer } = setup();
    const master = mixer.master as unknown as FakeGain;
    mixer.setMasterVolume(0.6);
    expect(master.gain.value).toBeCloseTo(0.6, 9);
    mixer.fadeMaster(0, 0.03);
    expect(master.gain.value).toBe(0);
    mixer.fadeMaster(1, 0.5);
    expect(master.gain.value).toBeCloseTo(0.6, 9);
  });
});
