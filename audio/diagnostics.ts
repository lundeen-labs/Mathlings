/**
 * What the sound engine is doing, written on <html> as data attributes (docs/plans/specs/audio-music-sfx.md
 * sections 2.7 and 6.8: the e2e suite reads exactly these names). With `?soundprobe=1` in the address, analysers
 * on the master, music and effects buses also write their level in dBFS every 250 ms. Nothing about the child,
 * nothing logged, nothing sent anywhere.
 *
 *   data-sound-unlocked   true / false
 *   data-sound-context    none / running / suspended / interrupted / closed
 *   data-sound-scene      silent, quiet, world, land:reef, area:reef/shell_beach
 *   data-sound-music      off / loading / playing
 *   data-sound-motif      on / off
 *   data-sound-ducked     true / false
 *   data-sound-sfx        how many effects actually started
 *   data-sound-last-sfx   the last effect asked for that started
 *   data-sound-sfx-ready  true once the effects module (audio/sfx) is loaded
 *   data-sound-rms-master|music|sfx   dBFS (probe only)
 */

export type DiagnosticKey = "unlocked" | "context" | "scene" | "music" | "motif" | "ducked" | "sfx" | "last-sfx" | "sfx-ready";

export class Diagnostics {
  private started = 0;
  private stopProbe: (() => void) | null = null;

  constructor(private readonly doc: Document) {}

  set(key: DiagnosticKey, value: string): void {
    this.doc.documentElement.setAttribute(`data-sound-${key}`, value);
  }

  /** An effect started: count it and name it. */
  sfxStarted(event: string): void {
    this.started += 1;
    this.set("sfx", String(this.started));
    this.set("last-sfx", event);
  }

  /** Whether the address asks for the level probes. */
  static probeAsked(search: string): boolean {
    return new URLSearchParams(search).get("soundprobe") === "1";
  }

  /**
   * Put analysers on three buses and write their RMS level in dBFS every 250 ms. Inputs: the context and the
   * buses. Replaces any probe already running.
   */
  probe(ctx: AudioContext, buses: { master: AudioNode; music: AudioNode; sfx: AudioNode }): void {
    this.stopProbe?.();
    const meters = Object.entries(buses).map(([name, node]) => {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      node.connect(analyser);
      return { name, analyser, data: new Float32Array(analyser.fftSize) };
    });
    const timer = setInterval(() => {
      for (const meter of meters) {
        meter.analyser.getFloatTimeDomainData(meter.data);
        let sum = 0;
        for (const v of meter.data) sum += v * v;
        const rms = Math.sqrt(sum / meter.data.length);
        this.doc.documentElement.setAttribute(`data-sound-rms-${meter.name}`, rms > 0 ? (20 * Math.log10(rms)).toFixed(1) : "-Infinity");
      }
    }, 250);
    this.stopProbe = () => {
      clearInterval(timer);
      for (const meter of meters) meter.analyser.disconnect();
    };
  }

  /** Stop the level probes. */
  stop(): void {
    this.stopProbe?.();
    this.stopProbe = null;
  }
}
