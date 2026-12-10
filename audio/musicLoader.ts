/**
 * The music loader (docs/plans/specs/audio-music-sfx.md sections 2.6, 3.3 and 3.4, with critique H2 and L5):
 * reads MUSIC's manifest (`public/audio/music/manifest.json`), picks the encoding this device plays, fetches each
 * stem whole, decodes it at 24 kHz, welds its loop seam, and keeps only what the current land needs.
 *
 * Memory (critique H2): decoded at 24 kHz; the bed and the motif (and area motifs) are kept mono, ambience and
 * cues stereo; one stem decodes at a time (a decode briefly holds the file at 48 kHz); only the current land is
 * resident (the World theme is released inside a land), plus the land being left until its crossfade ends.
 * The budget (musicLoader.test.ts): at most 24 MB steady and 48 MB during a land change.
 *
 * Encodings: WebM/Opus where the device plays it, else AAC/M4A; a missing file (a native app ships one encoding),
 * an HTML page served in its place (a static host's catch-all rewrite) or a decode failure moves to the next, and
 * the one that worked is remembered on this device.
 */
import type { SoundLandId } from "./soundIds";
import { WELD_SECONDS, weldLoop } from "./weld";

/** One encoded file (the manifest's shape, spec 6.3). */
export interface EncodedFile {
  path: string; // relative to BASE_URL, e.g. "audio/music/reef/bed.1a2b3c4d.webm"
  bytes: number;
}

/** A seamless loop: [loopStartFrame, loopStartFrame + loopFrames) at the source rate, with margins either side. */
export interface LoopFile {
  files: { webm: EncodedFile; m4a: EncodedFile };
  fileFrames: number;
  loopStartFrame: number;
  loopFrames: number;
  lufs: number;
}

/** A one-shot cue (celebrate, reward). */
export interface CueFile {
  files: { webm: EncodedFile; m4a: EncodedFile };
  frames: number;
  shortTermMaxLufs: number;
}

/** One land's music, as the engine reads it (a subset of MUSIC's landMusicSchema). */
export interface LandMusic {
  id: SoundLandId;
  tonicMidi: number;
  bpm: number;
  loopBars: number;
  areaBars: number;
  activityProfile: "music" | "quiet";
  bed: LoopFile;
  motif: LoopFile;
  ambience: LoopFile;
  areas: Record<string, LoopFile>;
  cues: { celebrate: CueFile; reward: CueFile };
}

/** The manifest, as the engine reads it (MUSIC's musicManifestSchema validates the full shape). */
export interface MusicManifest {
  version: number;
  sourceRate: number;
  marginFrames: number;
  lands: Partial<Record<SoundLandId, LandMusic>>;
}

/** Which stem of a land. */
export type Stem = "bed" | "motif" | "ambience" | { area: string };

/** A decoded, welded loop ready to play. */
export interface LoadedLoop {
  buffer: AudioBuffer;
  loopStart: number; // seconds into the buffer
  loopEnd: number; // seconds into the buffer
}

/** The rate everything is decoded at (critique H2: the 32 kHz tier is gone). */
export const DECODE_RATE = 24000;
/** Decoded memory budgets, bytes (spec 3.3). */
export const STEADY_BUDGET_BYTES = 24 * 1024 * 1024;
export const TRANSIENT_BUDGET_BYTES = 48 * 1024 * 1024;

const ENCODING_KEY = "wonderlings.musicEncoding"; // which encoding worked on this device (no child data)

/** Whether a stem is kept mono: the bed and the motifs are; ambience keeps its width (critique H2). */
export function stemIsMono(stem: Stem): boolean {
  return stem !== "ambience";
}

/** A stem's cache key. */
function stemKey(land: SoundLandId, stem: Stem | "celebrate" | "reward"): string {
  return typeof stem === "string" ? `${land}/${stem}` : `${land}/area:${stem.area}`;
}

/**
 * The decoded bytes a land holds while the child is in it: bed and motif mono, ambience stereo, the current area
 * motif mono, both cues stereo, every one with its margins, as float32 at `rate`. Inputs: the land's music, the
 * area being played (or null), the manifest's source rate and the decode rate. Returns bytes.
 */
export function landResidentBytes(land: LandMusic, area: string | null, sourceRate: number, rate: number = DECODE_RATE): number {
  const frames = (sourceFrames: number) => Math.ceil((sourceFrames * rate) / sourceRate);
  const loopBytes = (loop: LoopFile, channels: number) => frames(loop.fileFrames) * channels * 4;
  let bytes = loopBytes(land.bed, 1) + loopBytes(land.motif, 1) + loopBytes(land.ambience, 2);
  const areaLoop = area ? land.areas[area] : undefined;
  if (areaLoop) bytes += loopBytes(areaLoop, 1);
  bytes += (frames(land.cues.celebrate.frames) + frames(land.cues.reward.frames)) * 2 * 4;
  return bytes;
}

/**
 * The most a decode briefly adds while a stem is being decoded: the largest file at the source rate in stereo
 * (the browser decodes at the file's rate before it resamples). Input: a land's music. Returns bytes.
 */
export function decodePeakBytes(land: LandMusic): number {
  const loops = [land.bed, land.motif, land.ambience, ...Object.values(land.areas)];
  return Math.max(...loops.map((l) => l.fileFrames)) * 2 * 4;
}

export interface MusicLoaderDeps {
  fetch: (url: string) => Promise<Response>;
  /** Decode bytes at `rate` (an OfflineAudioContext's decodeAudioData, or the realtime context's). */
  decode: (bytes: ArrayBuffer) => Promise<AudioBuffer>;
  /** Make an empty buffer (for the mono downmix). */
  makeBuffer: (channels: number, length: number, rate: number) => AudioBuffer;
  /** Validate the manifest (MUSIC's zod schema when it is present). */
  parse: (raw: unknown) => MusicManifest;
  baseUrl: string;
  canPlayOpus: boolean;
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
  /** Whether a service worker controls the page now (a file fetched before it did is not in its cache). */
  controlled?: () => boolean;
}

type Encoding = "webm" | "m4a";

export class MusicLoader {
  private manifestPromise: Promise<MusicManifest | null> | null = null;
  private readonly loops = new Map<string, Promise<LoadedLoop | null>>();
  private readonly cues = new Map<string, Promise<AudioBuffer | null>>();
  private readonly sizes = new Map<string, number>(); // decoded bytes per key
  private queue: Promise<unknown> = Promise.resolve(); // one decode at a time
  private working: Encoding | null = null; // the encoding that worked this session
  private readonly uncached = new Set<string>(); // files fetched before a service worker controlled the page

  constructor(private readonly deps: MusicLoaderDeps) {
    try {
      const saved = deps.storage?.getItem(ENCODING_KEY);
      if (saved === "webm" || saved === "m4a") this.working = saved;
    } catch {
      // storage blocked: try the default order
    }
  }

  /** The encodings to try, best first: the one that worked, then WebM/Opus where playable, then AAC. */
  encodings(): Encoding[] {
    const order: Encoding[] = this.deps.canPlayOpus ? ["webm", "m4a"] : ["m4a"];
    if (this.working && order.includes(this.working)) return [this.working, ...order.filter((e) => e !== this.working)];
    return order;
  }

  /** The manifest, fetched once; null when it is missing or does not validate (the app then plays effects only). */
  manifest(): Promise<MusicManifest | null> {
    this.manifestPromise ??= this.deps
      .fetch(`${this.deps.baseUrl}audio/music/manifest.json`)
      .then(async (response) => (response.ok ? this.deps.parse(await response.json()) : null))
      .catch(() => null);
    return this.manifestPromise;
  }

  /** A land's music from the manifest, or null. */
  async land(land: SoundLandId): Promise<LandMusic | null> {
    return (await this.manifest())?.lands[land] ?? null;
  }

  /** Fetch one file in the first encoding that answers with audio, then decode it (one decode at a time). */
  private async fetchAndDecode(files: { webm: EncodedFile; m4a: EncodedFile }): Promise<AudioBuffer | null> {
    for (const encoding of this.encodings()) {
      try {
        const url = `${this.deps.baseUrl}${files[encoding].path}`;
        const response = await this.deps.fetch(url);
        if (!response.ok) continue;
        if (/^text\/html/i.test(response.headers.get("content-type") ?? "")) continue; // a catch-all page, not the file (L5)
        this.noteFetched(url);
        const bytes = await response.arrayBuffer();
        const decoded = await this.enqueue(() => this.deps.decode(bytes));
        this.remember(encoding);
        return decoded;
      } catch {
        // missing, blocked or undecodable: try the next encoding
      }
    }
    return null;
  }

  /** A file came over the network with no service worker in between: remember it for recache(). */
  private noteFetched(url: string): void {
    if (this.deps.controlled && !this.deps.controlled()) this.uncached.add(url);
  }

  /**
   * Ask again, through the service worker that now controls the page, for every file fetched before it did, so
   * its "music" cache holds them and the land plays offline next time (the browser's HTTP cache usually answers,
   * so this costs little). Returns how many were asked for.
   */
  async recache(): Promise<number> {
    if (this.deps.controlled && !this.deps.controlled()) return 0;
    const urls = [...this.uncached];
    this.uncached.clear();
    for (const url of urls) {
      try {
        const response = await this.deps.fetch(url);
        await response.arrayBuffer(); // read it whole: the worker caches what it passes on
      } catch {
        this.uncached.add(url); // offline or refused: try again at the next chance
      }
    }
    return urls.length;
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const run = this.queue.then(work, work);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private remember(encoding: Encoding): void {
    if (this.working === encoding) return;
    this.working = encoding;
    try {
      this.deps.storage?.setItem(ENCODING_KEY, encoding);
    } catch {
      // storage blocked: remembered for this session only
    }
  }

  /** Mix a decoded buffer down to one channel (the average), freeing the stereo one. */
  private toMono(buffer: AudioBuffer): AudioBuffer {
    if (buffer.numberOfChannels === 1) return buffer;
    const mono = this.deps.makeBuffer(1, buffer.length, buffer.sampleRate);
    const out = mono.getChannelData(0);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const channel = buffer.getChannelData(c);
      for (let i = 0; i < out.length; i++) out[i] += channel[i] / buffer.numberOfChannels;
    }
    return mono;
  }

  /** A land's loop stem, decoded and welded; null when the land, the stem or every file is missing. */
  loop(land: SoundLandId, stem: Stem): Promise<LoadedLoop | null> {
    const key = stemKey(land, stem);
    let pending = this.loops.get(key);
    if (pending) return pending;
    pending = (async () => {
      const manifest = await this.manifest();
      const music = manifest?.lands[land];
      const file = !music ? undefined : typeof stem === "string" ? music[stem] : music.areas[stem.area];
      if (!manifest || !file) return null;
      const decoded = await this.fetchAndDecode(file.files);
      if (!decoded) return null;
      const buffer = stemIsMono(stem) ? this.toMono(decoded) : decoded;
      const scale = buffer.sampleRate / manifest.sourceRate; // source frames -> decoded frames
      const loopStart = Math.round(file.loopStartFrame * scale);
      const loopFrames = Math.round(file.loopFrames * scale);
      const weldFrames = Math.round(WELD_SECONDS * buffer.sampleRate);
      for (let c = 0; c < buffer.numberOfChannels; c++) weldLoop(buffer.getChannelData(c), loopStart, loopFrames, weldFrames);
      this.sizes.set(key, buffer.length * buffer.numberOfChannels * 4);
      return { buffer, loopStart: loopStart / buffer.sampleRate, loopEnd: (loopStart + loopFrames) / buffer.sampleRate };
    })();
    this.loops.set(key, pending);
    pending.then((loaded) => {
      if (loaded === null) this.loops.delete(key); // retry next time
    });
    return pending;
  }

  /** A land's cue, decoded; null when missing. */
  cue(land: SoundLandId, cue: "celebrate" | "reward"): Promise<AudioBuffer | null> {
    const key = stemKey(land, cue);
    let pending = this.cues.get(key);
    if (pending) return pending;
    pending = (async () => {
      const file = (await this.land(land))?.cues[cue];
      if (!file) return null;
      const buffer = await this.fetchAndDecode(file.files);
      if (buffer) this.sizes.set(key, buffer.length * buffer.numberOfChannels * 4);
      return buffer;
    })();
    this.cues.set(key, pending);
    pending.then((loaded) => {
      if (loaded === null) this.cues.delete(key);
    });
    return pending;
  }

  /**
   * Fetch a land's area loops into the cache without decoding them, so an area opens quickly (spec 2.6). Input:
   * the land. Bytes only: nothing is decoded until the area opens.
   */
  async prefetchAreas(land: SoundLandId, only?: ReadonlySet<string>): Promise<void> {
    const music = await this.land(land);
    if (!music) return;
    const encoding = this.encodings()[0];
    for (const [place, area] of Object.entries(music.areas)) {
      if (only && !only.has(place)) continue; // a place that does not play yet: nothing to open quickly
      try {
        const url = `${this.deps.baseUrl}${area.files[encoding].path}`;
        const response = await this.deps.fetch(url);
        if (response.ok) this.noteFetched(url);
        await response.arrayBuffer();
      } catch {
        // a prefetch is only a head start
      }
    }
  }

  /**
   * Release every decoded buffer not in the given lands (references dropped; the sources are stopped by the
   * engine). Inputs: the lands to keep, and a land whose two win cues stay too (the scene's, for its effects).
   */
  keepOnly(lands: ReadonlySet<SoundLandId>, keepCuesOf: SoundLandId | null = null): void {
    const drop = (map: Map<string, unknown>, also: SoundLandId | null) => {
      for (const key of [...map.keys()]) {
        const land = key.split("/")[0] as SoundLandId;
        if (!lands.has(land) && land !== also) {
          map.delete(key);
          this.sizes.delete(key);
        }
      }
    };
    drop(this.loops, null);
    drop(this.cues, keepCuesOf);
  }

  /** Release one land's area loops except the one being played (moving between areas keeps one area resident). */
  keepArea(land: SoundLandId, area: string | null): void {
    for (const key of [...this.loops.keys()]) {
      if (key.startsWith(`${land}/area:`) && key !== `${land}/area:${area}`) {
        this.loops.delete(key);
        this.sizes.delete(key);
      }
    }
  }

  /** The decoded bytes held now. */
  residentBytes(): number {
    let total = 0;
    for (const bytes of this.sizes.values()) total += bytes;
    return total;
  }
}
