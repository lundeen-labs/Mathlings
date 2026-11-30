/**
 * The sound engine: the lazy chunk the facade (audio/sound.ts) loads on the first tap. It wires the shared
 * AudioContext, the mixer, the music loader and its loops, the effects (SFX's `audio/sfx`), the tap and board
 * sounds and the diagnostics together (docs/plans/specs/audio-music-sfx.md section 2, with the critique's
 * required changes). Nothing here has been heard: Tyler must listen (spec section 4.4).
 *
 * Per screen: the land's bed + motif + ambience on its page, the area's motif in its activities, the World theme
 * on the World map, ambience only in reading lands' activities, quiet for grown-ups, silence (and no context at
 * all) on the name screens. Land to land: the dip crossfade. Under every spoken line: the duck. Effects wait for
 * nothing, but a line waits for an effect's main energy (critique H3).
 */
import { LANDS, openPlaceById } from "../story/lands";
import { setSceneTap } from "../interaction/scene";
import { masterVolume, onMasterVolume } from "./volume";
import { stopSpeaking } from "./narration";
import { musicManifestSchema } from "./musicManifest";
import { armUnlock, type AudioView, type SfxOptions, type SoundEngine, type SoundPrefs, unlockedContext } from "./sound";
import type { CueId, SfxEvent, SoundLandId } from "./soundIds";
import { mixKind, sceneForView, sceneLand, sceneName } from "./scenes";
import { DIP, dbToGain, isTonal, type MixKind, narrationTrimDb, NOISE_ONLY_EVENTS, sceneMix, SPEECH_WAITS_MS } from "./mixMath";
import { Mixer, rampTo } from "./mixer";
import { DECODE_RATE, type LoadedLoop, type MusicManifest, MusicLoader } from "./musicLoader";
import { IDLE, idleStage, motifOnInCycle, msUntilNextIdleStage, nextBoundary, RateLimiter, VariantCounter } from "./scheduler";
import { installTapSfx, type TapSound } from "./tapSfx";
import { sceneSound } from "./sceneSfx";
import { pageHidden, setAudioSession, watchLifecycle } from "./context";
import { Diagnostics } from "./diagnostics";
import type { AudioScene } from "./sound";
import type { CastId } from "../game/characters/types";

/* ---------- the effects module (SFX's package), as the engine uses it (spec 6.2) ---------- */

/** What the engine tells SFX's recipes. */
export interface SfxRequest {
  land: SoundLandId;
  calm: boolean;
  variant: 0 | 1 | 2;
  count?: number;
  pan?: number;
  cast?: CastId;
}
/** A recipe, as far as the engine reads it. */
export interface RecipeLike {
  lengthSec: number;
  layers: readonly { kind: string; cue?: CueId }[];
}
export interface VoiceHandleLike {
  endsAt: number;
  stop(at?: number): void;
}
export interface SfxModule {
  sfxFor(event: SfxEvent, ctx: SfxRequest): RecipeLike | null;
  playRecipe(ac: BaseAudioContext, out: AudioNode, recipe: RecipeLike, when: number, cues: Partial<Record<CueId, AudioBuffer>>): VoiceHandleLike;
}
// SFX builds audio/sfx/ in parallel; until it lands the engine plays music only (data-sound-sfx-ready=false).
const SFX_LOADERS = import.meta.glob<SfxModule>("./sfx/effects.ts");

/* ---------- helpers ---------- */

/** Each guide's sound word, by cast (the land's places), to skip a sting its own line is about to say. */
const SOUND_WORDS: ReadonlyMap<string, string> = new Map(LANDS.flatMap((land) => land.places.map((p) => [p.guide.cast, letters(p.guide.sound)])));
/** Each guide's own land, by cast (a sting uses its guide's land, critique M4); the jungle cast's is the Jungle. */
const CAST_LANDS: ReadonlyMap<string, SoundLandId> = new Map(LANDS.flatMap((land) => land.places.map((p) => [p.guide.cast, land.id as SoundLandId])));

/** The places of a land a child can play now (only their area loops are worth fetching ahead). */
function playablePlaces(land: SoundLandId): Set<string> {
  const found = LANDS.find((l) => l.id === land);
  return new Set((found?.places ?? []).filter((p) => openPlaceById(p.id)?.land.id === land).map((p) => p.id));
}

/** A line's letters only, lower case ("Click, clack! I am" -> "clickclackiam"). */
function letters(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

/** Decode bytes with a context's decodeAudioData, the promise or the old callback form (Safari before 14.1). */
function decodeWith(ctx: BaseAudioContext, bytes: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const result = ctx.decodeAudioData(bytes, resolve, reject) as Promise<AudioBuffer> | undefined;
    result?.then(resolve, reject);
  });
}

/** Whether this browser plays Opus in WebM. */
function canPlayOpus(): boolean {
  try {
    return new Audio().canPlayType('audio/webm; codecs="opus"') !== "";
  } catch {
    return false;
  }
}

/** One land's music playing on the context: its groups, sources and breathing. */
interface LandPlayer {
  land: SoundLandId;
  musicGroup: GainNode;
  ambGroup: GainNode;
  motifGain: GainNode;
  areaGain: GainNode;
  bed: AudioBufferSourceNode | null;
  motif: AudioBufferSourceNode | null;
  ambience: AudioBufferSourceNode | null;
  area: { place: string; source: AudioBufferSourceNode | null; period: number } | null;
  start: number; // when the bed's loop began (context time), -1 before it starts
  period: number; // the bed's loop length (s)
  breathTimer: ReturnType<typeof setTimeout> | null;
  stopped: boolean;
}

/** Everything that lives on one AudioContext (rebuilt when the context is closed for the microphone, critique M11). */
interface Rig {
  ctx: AudioContext;
  mixer: Mixer;
  stopLifecycle: () => void;
  players: Map<SoundLandId, LandPlayer>;
  current: LandPlayer | null;
}

const MAX_VOICES = 6; // effects at once; the oldest makes room with a 20 ms fade (spec 1.7)
const SILENCE_SUSPEND_MS = 10_000; // nothing audible for 10 s: the context sleeps (battery)

/** Start the engine. Inputs: what the facade knew before it loaded. Returns the engine the facade talks to. */
export function startSoundEngine(
  init: { prefs: SoundPrefs; view: AudioView | null; holds: boolean; deviceVoice: boolean },
  /** Tests only: the effects module to use instead of audio/sfx (which may not exist yet). */
  deps: { sfx?: () => Promise<SfxModule> } = {},
): SoundEngine {
  const doc = document;
  const diag = new Diagnostics(doc);
  const probe = Diagnostics.probeAsked(window.location.search);
  let prefs = init.prefs;
  let view: AudioView | null = init.view;
  let scene: AudioScene = view ? sceneForView(view) : { kind: "silent" };
  let kind: MixKind = mixKind(scene);
  let speaking = init.holds;
  let deviceVoice = init.deviceVoice;
  let speechAt = 0; // performance.now() when the latest line actually starts
  let quietAt = 0; // performance.now() when the latest effect's main energy has passed
  let pendingGuide: { cast: CastId; land: SoundLandId } | null = null; // a sting waiting to see its tap's line
  let rig: Rig | null = null;
  let lastInput = performance.now();
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let idle: "active" | "bedOff" | "allOff" = "active";
  const variants = new VariantCounter();
  const limiter = new RateLimiter();
  const voices: { event: SfxEvent; handle: VoiceHandleLike }[] = [];
  let offline: BaseAudioContext | null = null;
  let prefetchTimer: ReturnType<typeof setTimeout> | null = null; // the one pending area prefetch
  const prefetched = new Set<SoundLandId>(); // lands whose area loops were fetched ahead this session

  const loader = new MusicLoader({
    fetch: (url) => fetch(url),
    decode: (bytes) => {
      try {
        offline ??= new OfflineAudioContext(2, 1, DECODE_RATE); // decode-time resampling to 24 kHz
        return decodeWith(offline, bytes);
      } catch {
        if (!rig) return Promise.reject(new Error("no context to decode on"));
        return decodeWith(rig.ctx, bytes); // no offline context here: the realtime rate (more memory)
      }
    },
    makeBuffer: (channels, length, rate) => {
      if (offline) return offline.createBuffer(channels, length, rate);
      if (rig) return rig.ctx.createBuffer(channels, length, rate);
      return new AudioBuffer({ numberOfChannels: channels, length, sampleRate: rate });
    },
    parse: (raw) => musicManifestSchema.parse(raw) as unknown as MusicManifest,
    baseUrl: import.meta.env.BASE_URL,
    canPlayOpus: canPlayOpus(),
    storage: (() => {
      try {
        return window.localStorage;
      } catch {
        return null;
      }
    })(),
    // Fetched before the service worker controlled the page: not in its "music" cache yet (offline, below).
    controlled: () => typeof navigator === "undefined" || !navigator.serviceWorker || navigator.serviceWorker.controller !== null,
  });

  // Offline after the first visit (review 2026-11-29): on a first launch the music starts seconds before the
  // service worker takes control, so the home land's files never reached its cache and played nothing offline.
  // Once the worker controls the page, the files fetched before it are asked for again, through it.
  try {
    const sw = navigator.serviceWorker;
    if (sw) {
      const recache = () => {
        if (sw.controller) void loader.recache();
      };
      sw.addEventListener("controllerchange", recache);
      void sw.ready.then(() => setTimeout(recache, 0), () => {});
    }
  } catch {
    // no service worker here (a native app, a private window): nothing to cache
  }

  // The effects module: loaded once, in the background; effects before it arrives are dropped.
  let sfx: SfxModule | null = null;
  const sfxLoad = deps.sfx ?? Object.values(SFX_LOADERS)[0];
  diag.set("sfx-ready", "false");
  if (sfxLoad) {
    void sfxLoad().then(
      (module) => {
        sfx = module;
        diag.set("sfx-ready", "true");
      },
      () => {},
    );
  }

  /* ---------- the rig: the context and its graph ---------- */

  function attach(ctx: AudioContext): void {
    if (rig?.ctx === ctx) return;
    detach();
    const mixer = new Mixer(ctx);
    mixer.setMasterVolume(masterVolume());
    mixer.setLevels({ music: prefs.music, effects: prefs.effects });
    const stopLifecycle = watchLifecycle(ctx, doc, window, {
      fade: (share, tc) => rig?.mixer.fadeMaster(share, tc),
      stopSpeaking,
      rearm: armUnlock,
      onState: (state) => diag.set("context", state),
    });
    rig = { ctx, mixer, stopLifecycle, players: new Map(), current: null };
    diag.set("unlocked", "true");
    diag.set("context", ctx.state);
    if (probe) diag.probe(ctx, { master: mixer.output, music: mixer.musicOut, sfx: mixer.sfxOut });
    mixer.fadeMaster(0, 0.001);
    mixer.fadeMaster(1, 2 / 3); // the first sound fades in over about 2 s
    applyScene(0.01);
    if (speaking) mixer.duck(true, deviceVoice);
  }

  function detach(): void {
    if (!rig) return;
    for (const player of rig.players.values()) stopPlayer(player, 0);
    for (const v of voices.splice(0)) v.handle.stop();
    rig.stopLifecycle();
    diag.stop();
    rig = null;
    diag.set("context", "none");
  }

  /** The name screens: no context while the microphone may be recording (critique M11). A new one is made later. */
  function closeForCapture(): void {
    const closing = rig;
    if (!closing) return;
    closing.mixer.fadeMaster(0, 0.05);
    detach();
    setAudioSession("auto"); // hand the session back for recording
    void closing.ctx.close().catch(() => {});
    diag.set("unlocked", "false");
    diag.set("music", "off");
  }

  /* ---------- the scene ---------- */

  function applyScene(timeConstant = 0.5): void {
    const now = rig;
    diag.set("scene", sceneName(scene));
    if (scene.kind === "silent") {
      closeForCapture();
      return;
    }
    if (!now) {
      armUnlock(); // left the name screen: the next tap makes a fresh context
      return;
    }
    setAudioSession("playback");
    const aside = scene.kind === "land" && scene.aside === true;
    const mix = sceneMix(kind, { calm: prefs.calm, aside });
    now.mixer.setScene(mix, kind, timeConstant);
    diag.set("motif", mix.motif ? "on" : "off");
    const land = sceneLand(scene);
    schedulePrefetch(scene.kind === "land" && prefs.music > 0 ? land : null);
    if (prefs.music === 0) {
      // Music and nature sounds off: nothing is fetched, decoded or looped at zero gain (review 2026-11-29).
      for (const player of [...now.players.values()]) stopPlayer(player, 0.5); // each releases its buffers as it ends
      now.current = null;
      loader.keepOnly(new Set(), land);
      if (land !== null && prefs.effects > 0) void loader.cue(land, "celebrate").then(() => loader.cue(land, "reward")); // the win cues are effects
      updateMusicDiag();
      return;
    }
    if (land === null || (mix.musicDb === null && mix.ambienceDb === null)) {
      // quiet (grown-ups), or a scene with neither music nor ambience: fade the music away, keep the buffers
      if (mix.ambienceDb === null && now.current) {
        const leaving = now.current;
        now.current = null;
        stopPlayer(leaving, 2.5);
      }
      updateMusicDiag();
      return;
    }
    let player = now.players.get(land);
    if (!player || player.stopped) {
      const previous = now.current;
      player = startPlayer(now, land, previous !== null);
      now.players.set(land, player);
      if (previous && previous !== player) {
        rampTo(previous.musicGroup.gain, 0, DIP.outTc, now.ctx.currentTime); // the old land fades fast
        rampTo(previous.ambGroup.gain, 0, DIP.outTc, now.ctx.currentTime);
        stopPlayer(previous, 2.5);
      }
      now.current = player;
    } else if (now.current !== player) {
      now.current = player;
    }
    setMotif(now, player, mix.motif, mix.motifPattern, scene.kind === "area" ? scene.place : null);
    updateMusicDiag();
  }

  /**
   * Fetch a land's area loops into the cache 2 s after its page settles, once per land and only for the places
   * that play now (review 2026-11-29: the page's two scene changes armed two prefetches, and leaving the land
   * did not cancel them). Input: the land whose page is showing, or null to cancel.
   */
  function schedulePrefetch(land: SoundLandId | null): void {
    if (prefetchTimer) clearTimeout(prefetchTimer);
    prefetchTimer = null;
    if (land === null || prefetched.has(land)) return;
    prefetchTimer = setTimeout(() => {
      prefetchTimer = null;
      if (sceneLand(scene) !== land || prefs.music === 0) return;
      prefetched.add(land);
      void loader.prefetchAreas(land, playablePlaces(land));
    }, 2000);
  }

  function updateMusicDiag(): void {
    const player = rig?.current;
    const mix = sceneMix(kind, { calm: prefs.calm });
    if (!player || prefs.music === 0 || (mix.musicDb === null && mix.ambienceDb === null)) diag.set("music", "off");
    else diag.set("music", player.bed || player.ambience ? "playing" : "loading");
  }

  /** Start a land's music: groups first, then the stems one by one (ambience first, then bed and motif together). */
  function startPlayer(now: Rig, land: SoundLandId, dip: boolean): LandPlayer {
    const { ctx, mixer } = now;
    const group = (into: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(into);
      return g;
    };
    const musicGroup = group(mixer.music);
    const ambGroup = group(mixer.ambience);
    const motifGain = ctx.createGain();
    motifGain.gain.value = 0;
    motifGain.connect(musicGroup);
    const areaGain = ctx.createGain();
    areaGain.gain.value = 0;
    areaGain.connect(musicGroup);
    const player: LandPlayer = { land, musicGroup, ambGroup, motifGain, areaGain, bed: null, motif: null, ambience: null, area: null, start: -1, period: 0, breathTimer: null, stopped: false };
    const enterAt = ctx.currentTime + (dip ? DIP.inDelay : 0); // the new land enters 0.5 s after the old one starts to fade
    rampTo(musicGroup.gain, 1, dip ? DIP.inTc : 0.05, enterAt);
    rampTo(ambGroup.gain, 1, dip ? DIP.inTc : 0.05, enterAt);
    const loop = (loaded: LoadedLoop, into: AudioNode, when: number) => {
      const source = ctx.createBufferSource();
      source.buffer = loaded.buffer;
      source.loop = true;
      source.loopStart = loaded.loopStart;
      source.loopEnd = loaded.loopEnd;
      source.connect(into);
      source.start(when, loaded.loopStart);
      return source;
    };
    void (async () => {
      loader.keepOnly(new Set([land, ...[...now.players.values()].filter((p) => !p.stopped).map((p) => p.land)]));
      const ambience = await loader.loop(land, "ambience");
      if (player.stopped || rig !== now) return;
      if (ambience) player.ambience = loop(ambience, ambGroup, Math.max(ctx.currentTime, enterAt));
      updateMusicDiag();
      const [bed, motif] = [await loader.loop(land, "bed"), await loader.loop(land, "motif")];
      if (player.stopped || rig !== now || !bed) return;
      const when = Math.max(ctx.currentTime + 0.05, enterAt);
      player.start = when;
      player.period = bed.loopEnd - bed.loopStart;
      player.bed = loop(bed, musicGroup, when);
      if (motif) player.motif = loop(motif, motifGain, when); // same `when`: bed and motif never drift
      updateMusicDiag();
      if (rig?.current === player) {
        const mix = sceneMix(kind, { calm: prefs.calm });
        setMotif(now, player, mix.motif, mix.motifPattern, scene.kind === "area" ? scene.place : null);
      }
      void loader.cue(land, "celebrate").then(() => loader.cue(land, "reward"));
    })();
    return player;
  }

  function stopPlayer(player: LandPlayer, afterS: number): void {
    if (player.stopped) return;
    player.stopped = true;
    if (player.breathTimer) clearTimeout(player.breathTimer);
    const ctx = player.musicGroup.context;
    rampTo(player.musicGroup.gain, 0, Math.max(0.02, afterS / 4), ctx.currentTime);
    rampTo(player.ambGroup.gain, 0, Math.max(0.02, afterS / 4), ctx.currentTime);
    const end = () => {
      for (const s of [player.bed, player.motif, player.ambience, player.area?.source ?? null]) {
        if (!s) continue;
        try {
          s.stop();
        } catch {
          // already stopped
        }
        s.disconnect();
      }
      player.musicGroup.disconnect();
      player.ambGroup.disconnect();
      if (rig?.players.get(player.land) === player) rig.players.delete(player.land);
      if (rig) loader.keepOnly(new Set([...rig.players.values()].map((p) => p.land)), sceneLand(scene)); // release the land's buffers (the scene's win cues stay)
    };
    if (afterS <= 0) end();
    else setTimeout(end, afterS * 1000);
  }

  /** Which motif plays and how it breathes; area motifs start on the next area-loop boundary of the bed. */
  function setMotif(now: Rig, player: LandPlayer, which: "land" | "area" | null, pattern: readonly (0 | 1)[], place: string | null): void {
    const { ctx } = now;
    if (player.breathTimer) clearTimeout(player.breathTimer);
    player.breathTimer = null;
    const barS = player.period > 0 ? player.period / 8 : 1; // about one bar
    if (which !== "land") rampTo(player.motifGain.gain, 0, barS / 3, ctx.currentTime); // the land motif fades over a bar
    if (which !== "area" && player.area) {
      const leaving = player.area;
      player.area = null;
      rampTo(player.areaGain.gain, 0, 0.3, ctx.currentTime);
      setTimeout(() => {
        try {
          leaving.source?.stop();
        } catch {
          // already stopped
        }
        leaving.source?.disconnect();
      }, 1500);
      loader.keepArea(player.land, null);
    }
    if (which === null || player.start < 0) return;
    if (which === "area" && place) {
      if (player.area?.place !== place) {
        const old = player.area;
        player.area = { place, source: null, period: 0 };
        if (old?.source) {
          rampTo(player.areaGain.gain, 0, 0.2, ctx.currentTime);
          setTimeout(() => old.source?.stop(), 1000);
        }
        void loader.loop(player.land, { area: place }).then((loaded) => {
          if (!loaded || player.stopped || player.area?.place !== place || rig !== now) return;
          loader.keepArea(player.land, place);
          const period = loaded.loopEnd - loaded.loopStart;
          const when = nextBoundary(ctx.currentTime + 0.1, player.start, period); // on the bed's phase
          const source = ctx.createBufferSource();
          source.buffer = loaded.buffer;
          source.loop = true;
          source.loopStart = loaded.loopStart;
          source.loopEnd = loaded.loopEnd;
          source.connect(player.areaGain);
          source.start(when, loaded.loopStart);
          player.area = { place, source, period };
          breathe(now, player, player.areaGain, pattern, period);
        });
      } else if (player.area.period > 0) {
        breathe(now, player, player.areaGain, pattern, player.area.period);
      }
      return;
    }
    breathe(now, player, player.motifGain, pattern, player.period);
  }

  /** At each loop boundary, open or rest the motif by its breathing pattern (a short fade at the boundary). */
  function breathe(now: Rig, player: LandPlayer, gain: GainNode, pattern: readonly (0 | 1)[], period: number): void {
    const { ctx } = now;
    const schedule = () => {
      if (player.stopped || rig !== now) return;
      const boundary = nextBoundary(ctx.currentTime + 0.05, player.start, period);
      const cycle = Math.round((boundary - player.start) / period);
      const current = Math.max(0, cycle - 1);
      // The cycle playing now (if just started) and the next one.
      if (ctx.currentTime - (boundary - period) < 0.3) rampTo(gain.gain, motifOnInCycle(pattern, current) ? 1 : 0, 0.05, ctx.currentTime);
      rampTo(gain.gain, motifOnInCycle(pattern, cycle) ? 1 : 0, 0.05, Math.max(ctx.currentTime, boundary - 0.15));
      player.breathTimer = setTimeout(schedule, Math.max(200, (boundary - ctx.currentTime + 0.2) * 1000));
    };
    rampTo(gain.gain, motifOnInCycle(pattern, Math.floor((ctx.currentTime - player.start) / period)) ? 1 : 0, 0.3, ctx.currentTime);
    schedule();
  }

  /* ---------- effects ---------- */

  function landFor(event: SfxEvent, opts: SfxOptions): SoundLandId {
    if (event === "travel" && opts.to) return opts.to;
    if (event === "guide" && opts.cast) return CAST_LANDS.get(opts.cast) ?? "jungle";
    return sceneLand(scene) ?? (view && (view.landId as SoundLandId)) ?? "jungle";
  }

  function play(event: SfxEvent, opts: SfxOptions, cast?: CastId): number {
    const now = rig;
    if (!now || !sfx || prefs.effects === 0 || masterVolume() === 0) return 0;
    if (now.ctx.state !== "running") void now.ctx.resume().catch(() => {});
    const nowMs = performance.now();
    const talking = speaking && nowMs >= speechAt;
    if (kind === "reading" && talking && !NOISE_ONLY_EVENTS.includes(event)) return 0; // no tone over a reading line (H5)
    if (!limiter.allow(event, nowMs, cast ?? opts.cast)) return 0;
    const land = landFor(event, opts);
    const recipe = sfx.sfxFor(event, { land, calm: prefs.calm, variant: variants.next(event), count: opts.count, pan: opts.pan, cast: cast ?? opts.cast });
    if (!recipe) return 0;
    const cues: Partial<Record<CueId, AudioBuffer>> = {};
    for (const layer of recipe.layers) if (layer.kind === "cue" && layer.cue) void loader.cue(land, layer.cue); // warm, for next time
    const resident = recipe.layers.filter((l) => l.kind === "cue" && l.cue).map((l) => l.cue as CueId);
    // A cue only plays once decoded; the engine decodes both on entering a land.
    void resident;
    const startVoice = (buffers: Partial<Record<CueId, AudioBuffer>>) => {
      if (rig !== now) return;
      if (event === "celebrate" || event === "reward") {
        for (const v of voices) if (v.event === "celebrate" || v.event === "reward") v.handle.stop(now.ctx.currentTime + 0.15); // one big cue at a time
        now.mixer.cueDuck(true);
      }
      while (voices.length >= MAX_VOICES) voices.shift()?.handle.stop(now.ctx.currentTime + 0.02);
      const handle = sfx!.playRecipe(now.ctx, isTonal(event) ? now.mixer.tonal : now.mixer.touch, recipe, now.ctx.currentTime, buffers);
      const entry = { event, handle };
      voices.push(entry);
      setTimeout(() => {
        const i = voices.indexOf(entry);
        if (i >= 0) voices.splice(i, 1);
        if (!voices.some((v) => v.event === "celebrate" || v.event === "reward")) rig?.mixer.cueDuck(false);
      }, Math.max(50, (handle.endsAt - now.ctx.currentTime) * 1000 + 50));
      diag.sfxStarted(event);
    };
    if (resident.length > 0) {
      void Promise.all(resident.map(async (cue) => [cue, await loader.cue(land, cue)] as const)).then((pairs) => {
        for (const [cue, buffer] of pairs) if (buffer) cues[cue] = buffer;
        startVoice(cues);
      });
    } else {
      startVoice(cues);
    }
    const wait = event === "guide" ? Math.min(SPEECH_WAITS_MS.guide, recipe.lengthSec * 1000) : SPEECH_WAITS_MS[event];
    quietAt = Math.max(quietAt, nowMs + wait);
    return wait;
  }

  /** A classified tap: play it, or (a guide) hold the sting a moment to see whether the tap asks for its line. */
  function onTap(sound: TapSound): void {
    noteInput();
    if (sound.event === "guide" && sound.cast) {
      pendingGuide = { cast: sound.cast, land: CAST_LANDS.get(sound.cast) ?? "jungle" };
      setTimeout(flushGuide, 0); // after the app's own click handler
      return;
    }
    play(sound.event, {});
  }

  function flushGuide(): number {
    const pending = pendingGuide;
    pendingGuide = null;
    return pending ? play("guide", { cast: pending.cast }) : 0;
  }

  /* ---------- idleness and battery ---------- */

  function noteInput(): void {
    lastInput = performance.now();
    if (idle !== "active") {
      idle = "active";
      if (rig && rig.ctx.state !== "running" && !pageHidden(doc)) void rig.ctx.resume().catch(() => {});
      rig?.mixer.setIdle("active");
    }
    armIdle();
    checkAudible();
  }

  function armIdle(): void {
    if (idleTimer) clearTimeout(idleTimer);
    const wait = msUntilNextIdleStage(performance.now() - lastInput);
    if (wait === null) return;
    idleTimer = setTimeout(() => {
      idle = idleStage(performance.now() - lastInput);
      rig?.mixer.setIdle(idle);
      if (idle === "allOff") {
        const sleeping = rig;
        setTimeout(() => {
          if (idle === "allOff" && sleeping && rig === sleeping) void sleeping.ctx.suspend().catch(() => {});
        }, IDLE.allFadeS * 1000);
      }
      armIdle();
    }, wait + 5);
  }

  /** Nothing audible for 10 s (muted, or both music and effects off): let the context sleep (critique L2). */
  function checkAudible(): void {
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = null;
    const silent = masterVolume() === 0 || (prefs.music === 0 && prefs.effects === 0);
    if (!silent) {
      if (rig && rig.ctx.state === "suspended" && idle !== "allOff" && !pageHidden(doc)) void rig.ctx.resume().catch(() => {});
      return;
    }
    const sleeping = rig;
    silenceTimer = setTimeout(() => {
      if (sleeping && rig === sleeping && !speaking) void sleeping.ctx.suspend().catch(() => {});
    }, SILENCE_SUSPEND_MS);
  }

  const onInput = () => noteInput();
  doc.addEventListener("pointerdown", onInput, { capture: true, passive: true });
  doc.addEventListener("keydown", onInput, { capture: true, passive: true });
  installTapSfx(doc, onTap);
  setSceneTap((ev, sc) => {
    const sound = sceneSound(ev, sc);
    if (sound) play(sound.event, sound.opts);
  });
  onMasterVolume((v) => {
    rig?.mixer.setMasterVolume(v);
    checkAudible();
  });

  const engine: SoundEngine = {
    setPrefs(next) {
      const calmChanged = next.calm !== prefs.calm;
      const musicSwitched = (next.music === 0) !== (prefs.music === 0);
      prefs = next;
      rig?.mixer.setLevels({ music: next.music, effects: next.effects });
      if (calmChanged || musicSwitched) applyScene();
      updateMusicDiag();
      checkAudible();
    },
    setView(next) {
      view = next;
      const nextScene = sceneForView(next);
      if (sceneName(nextScene) === sceneName(scene) && (nextScene.kind !== "land" || scene.kind !== "land" || nextScene.aside === scene.aside)) return;
      scene = nextScene;
      kind = mixKind(scene);
      applyScene(scene.kind === "quiet" ? 2 / 3 : 0.5); // the grown-ups' quiet fades out over about 2 s
    },
    play(event, opts) {
      play(event, opts);
    },
    duck(active, device) {
      speaking = active;
      deviceVoice = device;
      const delayS = Math.max(0, speechAt - performance.now()) / 1000;
      rig?.mixer.duck(active, device, delayS);
      diag.set("ducked", active ? "true" : "false");
    },
    beforeSpeech(text, speaker) {
      let wait = 0;
      if (pendingGuide) {
        const word = SOUND_WORDS.get(pendingGuide.cast);
        const saysItsSound = pendingGuide.cast === speaker && word !== undefined && word.length > 0 && letters(text).startsWith(word);
        if (saysItsSound) pendingGuide = null; // the voice says the sound word itself: no sting (critique H3)
        else wait = flushGuide(); // the sting first, then the line
      }
      wait = Math.max(wait, quietAt - performance.now());
      wait = Math.max(0, Math.min(1500, wait));
      speechAt = performance.now() + wait;
      if (kind === "reading" && rig) {
        // A reading line never meets a tone: anything still ringing stops as the line starts (critique H5).
        for (const v of voices) if (isTonal(v.event)) v.handle.stop(rig.ctx.currentTime + wait / 1000);
      }
      return wait;
    },
    preview(which, level) {
      const now = rig;
      if (!now) return;
      // The grown-up's new level, now: the saved settings reach setPrefs only after the next render (review
      // 2026-11-29: turning effects back on played no preview because the old level, 0, was still set).
      const musicSwitched = which === "music" && (level === 0) !== (prefs.music === 0);
      prefs = which === "effects" ? { ...prefs, effects: level } : { ...prefs, music: level };
      now.mixer.setLevels({ music: prefs.music, effects: prefs.effects });
      if (musicSwitched) applyScene(); // Music back on: setPrefs will see no switch now, so the scene starts here
      checkAudible();
      if (which === "effects") {
        play("correct", {});
        return;
      }
      const land = sceneLand({ kind: "land", land: (view?.landId as SoundLandId) ?? "jungle" }) ?? "jungle";
      void loader.loop(land, "bed").then((bed) => {
        if (!bed || rig !== now || prefs.music === 0) return; // turned off again meanwhile
        const gain = now.ctx.createGain();
        gain.gain.value = 0;
        gain.connect(now.mixer.master);
        const level = prefs.music * dbToGain(narrationTrimDb()); // the music level as it plays on a land page
        const t = now.ctx.currentTime;
        rampTo(gain.gain, level, 0.1, t); // 3 s of the land's bed at the new level
        rampTo(gain.gain, 0, 0.25, t + 2.5);
        const source = now.ctx.createBufferSource();
        source.buffer = bed.buffer;
        source.connect(gain);
        source.start(t, bed.loopStart, 3.5);
        source.onended = () => gain.disconnect();
      });
    },
    voiceOut() {
      return rig ? { context: rig.ctx, destination: rig.mixer.voice } : null;
    },
    adopt(ctx) {
      attach(ctx);
    },
  };

  const first = unlockedContext();
  if (first) attach(first);
  noteInput();
  return engine;
}
