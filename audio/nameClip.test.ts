// The name clip: silence trimmed before and after, the peak set to -1.5 dBFS, played through the master
// volume, and the fallback chain recording -> device voice (on-device voices only) -> silence.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NameAudioRow } from "../persistence/db";
import { NAME_PEAK_DBFS, normalisePeak, playNameClip, speakName, TRIM_PAD_MS, TRIM_WINDOW_MS, trimSilence } from "./nameClip";
import { setMasterVolume } from "./volume";

// The sound facade: by default the engine is not running (no shared voice bus); holds are recorded.
const sound = vi.hoisted(() => ({
  voiceOut: null as { context: unknown; destination: unknown } | null,
  holds: [] as { expected: number | undefined; device: boolean; released: number }[],
}));
vi.mock("./sound", () => ({
  soundVoiceOut: () => sound.voiceOut,
  holdVoice: (expected?: number, opts: { deviceVoice?: boolean } = {}) => {
    const hold = { expected, device: opts.deviceVoice === true, released: 0 };
    sound.holds.push(hold);
    return () => {
      hold.released += 1;
    };
  },
  beforeSpeech: () => 0,
  releaseAllVoice: () => {},
}));

const RATE = 8000; // a small sample rate keeps the test arrays short

/**
 * Build a test clip: silence (or faint noise), a tone, then silence again.
 * Inputs: seconds of lead, tone and tail, the tone's amplitude and the noise level. Returns the samples.
 */
function clip(lead: number, tone: number, tail: number, amplitude: number, noise = 0): Float32Array {
  const out = new Float32Array(Math.round((lead + tone + tail) * RATE)); // the whole clip
  const toneFrom = Math.round(lead * RATE); // first tone sample
  const toneTo = toneFrom + Math.round(tone * RATE); // one past the last tone sample
  for (let i = 0; i < out.length; i++) {
    const inTone = i >= toneFrom && i < toneTo; // is this sample part of the tone?
    out[i] = inTone ? amplitude * Math.sin((2 * Math.PI * 440 * i) / RATE) : noise * (i % 2 === 0 ? 1 : -1); // a 440 Hz tone, else faint alternating noise
  }
  return out; // the test clip
}

/** The loudest absolute sample of a clip, in dBFS. Input: samples. Returns decibels below full scale. */
function peakDbfs(samples: Float32Array): number {
  let peak = 0; // largest absolute sample
  for (const s of samples) peak = Math.max(peak, Math.abs(s)); // find it
  return 20 * Math.log10(peak); // as decibels
}

describe("trimSilence", () => {
  it("cuts leading and trailing silence, keeping the tone plus a short pad", () => {
    const trimmed = trimSilence(clip(0.5, 0.5, 0.5, 0.5), RATE); // half a second of tone between half-second silences
    const toneSamples = 0.5 * RATE; // the tone's length
    const slack = (2 * (TRIM_PAD_MS + TRIM_WINDOW_MS) * RATE) / 1000; // pad and one window of rounding either side
    expect(trimmed.length).toBeGreaterThanOrEqual(toneSamples); // none of the tone is lost
    expect(trimmed.length).toBeLessThanOrEqual(toneSamples + slack); // almost all of the 1 s of silence is gone
  });

  it("treats faint background noise as silence", () => {
    const trimmed = trimSilence(clip(0.5, 0.5, 0.5, 0.5, 0.002), RATE); // the same clip over -54 dBFS hiss
    expect(trimmed.length).toBeLessThanOrEqual(0.5 * RATE + (2 * (TRIM_PAD_MS + TRIM_WINDOW_MS) * RATE) / 1000); // the hiss is trimmed too
  });

  it("returns an empty clip when there is nothing but silence", () => {
    expect(trimSilence(new Float32Array(RATE), RATE).length).toBe(0); // one second of zeros holds no name
  });
});

describe("normalisePeak", () => {
  it("raises a quiet clip's peak to -1.5 dBFS within 0.1 dB", () => {
    expect(Math.abs(peakDbfs(normalisePeak(clip(0, 0.5, 0, 0.05))) - NAME_PEAK_DBFS)).toBeLessThan(0.1); // quiet recording raised
  });

  it("lowers a loud clip's peak to -1.5 dBFS within 0.1 dB", () => {
    expect(Math.abs(peakDbfs(normalisePeak(clip(0, 0.5, 0, 0.99))) - NAME_PEAK_DBFS)).toBeLessThan(0.1); // loud recording lowered
  });

  it("leaves silence as silence", () => {
    expect(Array.from(normalisePeak(new Float32Array(10)))).toEqual(new Array(10).fill(0)); // nothing to scale
  });
});

// ---- A fake Web Audio context that records what the module asks of it ----

/** One fake AudioBuffer: channels of samples at a rate. */
class FakeBuffer {
  channels: Float32Array[]; // the samples per channel
  sampleRate: number; // samples per second
  /** Make a buffer. Inputs: channel count, length in samples and sample rate. */
  constructor(count: number, length: number, rate: number) {
    this.channels = Array.from({ length: count }, () => new Float32Array(length)); // zeroed channels
    this.sampleRate = rate; // remember the rate
  }
  get numberOfChannels() {
    return this.channels.length; // channel count
  }
  get length() {
    return this.channels[0].length; // samples per channel
  }
  get duration() {
    return this.length / this.sampleRate; // seconds
  }
  /** One channel's samples. Input: channel index. */
  getChannelData(c: number) {
    return this.channels[c]; // the live array, as Web Audio returns it
  }
}

const made = { gains: [] as { gain: { value: number } }[], sources: [] as { buffer: FakeBuffer | null; start: ReturnType<typeof vi.fn>; onended: (() => void) | null }[] }; // what the module created
let decodeResult: FakeBuffer | Error = new FakeBuffer(1, 0, RATE); // what decodeAudioData hands back next

/** The fake AudioContext the module constructs. */
class FakeContext {
  state = "running"; // already running, no resume needed
  destination = {}; // the speakers
  /** Decode bytes: returns the prepared result, or rejects with it. */
  decodeAudioData() {
    return decodeResult instanceof Error ? Promise.reject(decodeResult) : Promise.resolve(decodeResult); // as set by the test
  }
  /** A new buffer. Inputs: channels, length, rate. */
  createBuffer(count: number, length: number, rate: number) {
    return new FakeBuffer(count, length, rate); // a fake buffer
  }
  /** A gain node whose value the test reads. */
  createGain() {
    const node = { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() }; // a fake volume knob
    made.gains.push(node); // let the test see it
    return node; // to the module
  }
  /** A buffer source whose start the test sees. */
  createBufferSource() {
    const node = { buffer: null as FakeBuffer | null, start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(), onended: null as (() => void) | null }; // a fake player
    made.sources.push(node); // let the test see it
    return node; // to the module
  }
  resume() {
    return Promise.resolve(); // nothing to resume
  }
}

const row = (n: number): NameAudioRow => ({ bytes: new ArrayBuffer(n), mime: "audio/webm", durationMs: 600, recordedAt: 0 }); // a stored recording of n bytes

/** A fake on-device or remote voice. Inputs: whether it runs on the device. */
const voice = (local: boolean) => ({ name: "Test voice", lang: "en-US", localService: local, default: true, voiceURI: "test" }); // as getVoices returns it

/** Install a fake speech engine. Input: the voices it reports. Returns the speak spy and the spoken lines. */
function fakeSpeech(voices: ReturnType<typeof voice>[]) {
  const spoken: { text: string; volume: number; onend: (() => void) | null }[] = []; // every line handed to speak
  const speak = vi.fn((u: { text: string; volume: number; onend: (() => void) | null }) => {
    spoken.push(u); // remember it
    queueMicrotask(() => u.onend?.()); // finish speaking straight away
  });
  vi.stubGlobal("speechSynthesis", { getVoices: () => voices, speak, cancel: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }); // the engine
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      text: string; // the line
      volume = 1; // its loudness
      onend: (() => void) | null = null; // called when spoken
      /** Make a line. Input: its text. */
      constructor(text: string) {
        this.text = text; // remember the line
      }
    },
  ); // the line type
  return { speak, spoken }; // for assertions
}

describe("playNameClip", () => {
  beforeEach(() => {
    made.gains = []; // fresh record of gains
    made.sources = []; // fresh record of sources
    vi.stubGlobal("AudioContext", FakeContext); // the module's Web Audio
  });
  afterEach(() => {
    vi.unstubAllGlobals(); // put the real globals back
    setMasterVolume(0.6); // the default volume again
  });

  it("plays the trimmed, normalised clip at the master volume and resolves when it ends", async () => {
    const decoded = new FakeBuffer(1, 0, RATE); // what the bytes decode to
    decoded.channels[0] = clip(0.5, 0.5, 0.5, 0.1); // a quiet name between silences
    decodeResult = decoded; // decode returns it
    setMasterVolume(0.4); // the player turned it down
    const done = playNameClip(row(100)); // start playing
    await vi.waitFor(() => expect(made.sources.length).toBe(1)); // a source was made
    const source = made.sources[0]; // the player
    expect(source.start).toHaveBeenCalled(); // and started
    expect(made.gains[0].gain.value).toBe(0.4); // at the master volume
    const played = source.buffer as FakeBuffer; // what it plays
    expect(played.length).toBeLessThan(0.5 * RATE + (2 * (TRIM_PAD_MS + TRIM_WINDOW_MS) * RATE) / 1000 + 1); // silence trimmed
    expect(Math.abs(peakDbfs(played.channels[0]) - NAME_PEAK_DBFS)).toBeLessThan(0.1); // peak at -1.5 dBFS
    setMasterVolume(0.8); // the player turns it up mid-clip
    expect(made.gains[0].gain.value).toBe(0.8); // the clip follows
    source.onended?.(); // the clip finishes
    await expect(done).resolves.toBe(true); // and the promise resolves
  });
});

describe("playNameClip on the sound engine", () => {
  beforeEach(() => {
    made.gains = [];
    made.sources = [];
    sound.holds.length = 0;
    vi.stubGlobal("AudioContext", FakeContext);
  });
  afterEach(() => {
    sound.voiceOut = null;
    vi.unstubAllGlobals();
    setMasterVolume(0.6);
  });

  it("plays on the engine's voice bus at unity (the bus carries the master volume) and ducks the music while the name plays", async () => {
    const shared = new FakeContext();
    const bus = { name: "voice bus" };
    sound.voiceOut = { context: shared, destination: bus };
    const decoded = new FakeBuffer(1, 0, RATE);
    decoded.channels[0] = clip(0.1, 0.5, 0.1, 0.3);
    decodeResult = decoded;
    setMasterVolume(0.4);
    const done = playNameClip(row(200));
    await vi.waitFor(() => expect(made.sources.length).toBe(1));
    const gain = made.gains[0] as unknown as { gain: { value: number }; connect: ReturnType<typeof vi.fn> };
    expect(gain.gain.value).toBe(1); // not the master volume twice
    expect(gain.connect).toHaveBeenCalledWith(bus);
    expect(sound.holds).toHaveLength(1);
    expect(sound.holds[0].released).toBe(0);
    made.sources[0].onended?.();
    await expect(done).resolves.toBe(true);
    expect(sound.holds[0].released).toBe(1);
  });
});

describe("speakName", () => {
  beforeEach(() => {
    made.gains = []; // fresh record of gains
    made.sources = []; // fresh record of sources
  });
  afterEach(() => {
    vi.unstubAllGlobals(); // put the real globals back
    setMasterVolume(0.6); // the default volume again
  });

  it("uses the recording when there is one, without the device voice", async () => {
    vi.stubGlobal("AudioContext", FakeContext); // Web Audio present
    const decoded = new FakeBuffer(1, 0, RATE); // what the bytes decode to
    decoded.channels[0] = clip(0.1, 0.3, 0.1, 0.5); // a short name
    decodeResult = decoded; // decode returns it
    const { speak } = fakeSpeech([voice(true)]); // a device voice is available too
    const result = speakName("Mia", row(200)); // say the name
    await vi.waitFor(() => expect(made.sources.length).toBe(1)); // the recording started
    made.sources[0].onended?.(); // and finished
    await expect(result).resolves.toBe("recording"); // the recording was used
    expect(speak).not.toHaveBeenCalled(); // the device voice stayed quiet
  });

  it("falls back to an on-device voice at the master volume when there is no recording", async () => {
    const { speak, spoken } = fakeSpeech([voice(true)]); // one on-device voice
    setMasterVolume(0.2); // quiet
    await expect(speakName("Mia", undefined)).resolves.toBe("device-voice"); // the device said it
    expect(speak).toHaveBeenCalledTimes(1); // once
    expect(spoken[0].text).toBe("Mia"); // the name only
    expect(spoken[0].volume).toBe(0.2); // at the master volume
  });

  it("falls back to the device voice when the recording cannot be decoded or played", async () => {
    vi.stubGlobal("AudioContext", FakeContext); // Web Audio present
    decodeResult = new Error("not audio"); // but the bytes do not decode
    vi.stubGlobal(
      "Audio",
      class {
        volume = 1; // its loudness
        onended: (() => void) | null = null; // end handler
        onerror: (() => void) | null = null; // error handler
        /** Refuse to play, as a broken clip does. */
        play() {
          return Promise.reject(new Error("cannot play")); // the element refuses
        }
        pause() {} // nothing to pause
      },
    ); // the plain audio element fails as well
    const { speak } = fakeSpeech([voice(true)]); // an on-device voice
    await expect(speakName("Mia", row(50))).resolves.toBe("device-voice"); // the device voice stepped in
    expect(speak).toHaveBeenCalledTimes(1); // once
  });

  it("stays silent rather than use a remote voice", async () => {
    const { speak } = fakeSpeech([voice(false)]); // only a voice that would send the name away
    await expect(speakName("Mia", undefined)).resolves.toBe("silent"); // nothing said
    expect(speak).not.toHaveBeenCalled(); // the remote voice was never used
  });

  it("stays silent when there is no speech engine at all", async () => {
    vi.stubGlobal("speechSynthesis", undefined); // no engine
    await expect(speakName("Mia", undefined)).resolves.toBe("silent"); // the bubble carries the name
  });
});
