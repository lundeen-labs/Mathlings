/**
 * A recording stand-in for the Web Audio API, for the sound engine's unit tests (happy-dom has no AudioContext).
 * It builds no sound: every node remembers what it was connected to and every parameter the automation it was
 * given, so a test can read the graph and the scheduled ramps. Used only by tests.
 */

export interface Automation {
  kind: "set" | "target" | "linear" | "cancel";
  value: number;
  time: number;
  timeConstant?: number;
}

export class FakeParam {
  value: number;
  readonly events: Automation[] = [];
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime(value: number, time: number): this {
    this.events.push({ kind: "set", value, time });
    this.value = value;
    return this;
  }
  setTargetAtTime(value: number, time: number, timeConstant: number): this {
    this.events.push({ kind: "target", value, time, timeConstant });
    this.value = value; // the value it heads for, which is what a test asks about
    return this;
  }
  linearRampToValueAtTime(value: number, time: number): this {
    this.events.push({ kind: "linear", value, time });
    this.value = value;
    return this;
  }
  cancelScheduledValues(time: number): this {
    this.events.push({ kind: "cancel", value: this.value, time });
    return this;
  }
  /** The last value scheduled (what the parameter is heading for). */
  get target(): number {
    return this.value;
  }
}

export class FakeNode {
  readonly outputs: FakeNode[] = [];
  disconnected = 0;
  constructor(readonly kind: string, readonly context: FakeAudioContext) {
    context.nodes.push(this);
  }
  connect<T extends FakeNode>(to: T): T {
    this.outputs.push(to);
    return to;
  }
  disconnect(): void {
    this.outputs.length = 0;
    this.disconnected += 1;
  }
}

export class FakeGain extends FakeNode {
  readonly gain = new FakeParam(1);
}

export class FakeBiquad extends FakeNode {
  type = "lowpass";
  readonly frequency = new FakeParam(350);
  readonly Q = new FakeParam(1);
  readonly gain = new FakeParam(0);
}

export class FakeCompressor extends FakeNode {
  readonly threshold = new FakeParam(-24);
  readonly knee = new FakeParam(30);
  readonly ratio = new FakeParam(12);
  readonly attack = new FakeParam(0.003);
  readonly release = new FakeParam(0.25);
}

export class FakePanner extends FakeNode {
  readonly pan = new FakeParam(0);
}

export class FakeAnalyser extends FakeNode {
  fftSize = 2048;
  getFloatTimeDomainData(out: Float32Array): void {
    out.fill(0);
  }
}

export class FakeBuffer {
  readonly channels: Float32Array[];
  constructor(readonly numberOfChannels: number, readonly length: number, readonly sampleRate: number) {
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration(): number {
    return this.length / this.sampleRate;
  }
  getChannelData(channel: number): Float32Array {
    return this.channels[channel];
  }
}

export class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  started: { when: number; offset: number } | null = null;
  stoppedAt: number | null = null;
  onended: (() => void) | null = null;
  start(when = 0, offset = 0): void {
    this.started = { when, offset };
    this.context.sourcesStarted += 1;
  }
  stop(when = 0): void {
    this.stoppedAt = when;
  }
}

export class FakeAudioContext {
  readonly nodes: FakeNode[] = [];
  readonly destination: FakeNode;
  currentTime = 0;
  sampleRate = 48000;
  state: "suspended" | "running" | "closed" | "interrupted" = "suspended";
  sourcesStarted = 0;
  resumes = 0;
  suspends = 0;
  closes = 0;
  onstatechange: (() => void) | null = null;
  private listeners: Record<string, (() => void)[]> = {};

  constructor() {
    this.destination = new FakeNode("destination", this);
  }
  createGain(): FakeGain {
    return new FakeGain("gain", this);
  }
  createBiquadFilter(): FakeBiquad {
    return new FakeBiquad("biquad", this);
  }
  createDynamicsCompressor(): FakeCompressor {
    return new FakeCompressor("compressor", this);
  }
  createStereoPanner(): FakePanner {
    return new FakePanner("panner", this);
  }
  createAnalyser(): FakeAnalyser {
    return new FakeAnalyser("analyser", this);
  }
  createBufferSource(): FakeSource {
    return new FakeSource("source", this);
  }
  createBuffer(channels: number, length: number, rate: number): FakeBuffer {
    return new FakeBuffer(channels, length, rate);
  }
  resume(): Promise<void> {
    this.resumes += 1;
    if (this.state !== "closed") this.setState("running");
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.suspends += 1;
    if (this.state !== "closed") this.setState("suspended");
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.closes += 1;
    this.setState("closed");
    return Promise.resolve();
  }
  addEventListener(type: string, fn: () => void): void {
    (this.listeners[type] ??= []).push(fn);
  }
  removeEventListener(type: string, fn: () => void): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
  }
  /** Tests: change the state and tell the listeners, as a browser would. */
  setState(state: FakeAudioContext["state"]): void {
    this.state = state;
    for (const fn of this.listeners.statechange ?? []) fn();
    this.onstatechange?.();
  }
  /** Every node of a kind, in creation order. */
  all<T extends FakeNode>(kind: string): T[] {
    return this.nodes.filter((n) => n.kind === kind) as T[];
  }
}

/** The fake as the type the engine expects (the engine reads only what the fake implements). */
export function asContext(fake: FakeAudioContext): AudioContext {
  return fake as unknown as AudioContext;
}
