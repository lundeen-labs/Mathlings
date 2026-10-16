/**
 * The offline narration sprite: every spoken line, pre-rendered by Kokoro-82M
 * (`scripts/narration/render.py`) and packed into one audio file plus a manifest of
 * `id -> [startMs, durationMs]`. Howler plays a clip by seeking to its offset.
 *
 * Loading is lazy (nothing is fetched until the first line is spoken) and entirely
 * same-origin static files, which the service worker precaches so narration works
 * offline. The audio is fetched into a Blob and handed to Howler's HTML5 mode as an
 * object URL: Web Audio mode would decode hours of speech into a multi-gigabyte
 * PCM buffer, and a plain URL would need the service worker to answer Range
 * requests, which a Blob URL gets from the browser for free.
 */

import { z } from "zod";
import type { Howl as HowlInstance } from "howler";

const SPRITE_BASENAME = "audio/narration";

const manifestSchema = z.record(z.tuple([z.number().int().nonnegative(), z.number().int().positive()]));

/** `id -> [startMs, durationMs]`, the shape Howler's `sprite` option takes. */
type SpriteManifest = z.infer<typeof manifestSchema>;

type SpriteStatus = "idle" | "loading" | "ready" | "failed";

/**
 * A failed load is not final: once this long has passed the next caller tries again,
 * so one dropped connection does not silence the sprite for the rest of the session.
 */
const RETRY_AFTER_MS = 30_000;

interface LoadedSprite {
  howl: HowlInstance;
  manifest: SpriteManifest;
  objectUrl: string;
}

let status: SpriteStatus = "idle";
let loaded: LoadedSprite | null = null;
let loading: Promise<boolean> | null = null;
let failedAt = 0;

function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}${file}`;
}

/**
 * The encodings shipped, best first. WebM/Opus is the small one; MP3 covers
 * browsers that cannot play Opus in WebM.
 */
function pickEncoding(): { extension: "webm" | "mp3"; mime: string } {
  try {
    if (new Audio().canPlayType('audio/webm; codecs="opus"') !== "") {
      return { extension: "webm", mime: "audio/webm" };
    }
  } catch {
    // No media support probe available: fall through to MP3.
  }
  return { extension: "mp3", mime: "audio/mpeg" };
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`narration asset ${url} failed with HTTP ${response.status}`);
  return response;
}

async function loadSprite(): Promise<boolean> {
  let objectUrl: string | null = null;
  try {
    const encoding = pickEncoding();
    const [manifestResponse, audioResponse, howlerModule] = await Promise.all([
      fetchOk(assetUrl(`${SPRITE_BASENAME}.json`)),
      fetchOk(assetUrl(`${SPRITE_BASENAME}.${encoding.extension}`)),
      import("howler"),
    ]);
    const manifest = manifestSchema.parse(await manifestResponse.json());
    objectUrl = URL.createObjectURL(await audioResponse.blob());
    const src = objectUrl;
    const { Howl } = howlerModule;

    const howl = await new Promise<HowlInstance>((resolve, reject) => {
      const instance: HowlInstance = new Howl({
        src: [src],
        format: [encoding.extension],
        html5: true,
        preload: true,
        sprite: manifest,
        onload: () => resolve(instance),
        onloaderror: (_id, error) => reject(new Error(`narration sprite failed to decode: ${String(error)}`)),
      });
    });

    loaded = { howl, manifest, objectUrl };
    status = "ready";
    return true;
  } catch {
    // The blob holds the whole audio file (tens of MiB); do not keep it alive.
    if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
    status = "failed";
    failedAt = Date.now();
    return false;
  }
}

/** Where the sprite is in its lifecycle. A failed load reads `failed` until the retry delay passes, then `idle`. */
export function spriteStatus(): SpriteStatus {
  if (status === "failed" && Date.now() - failedAt >= RETRY_AFTER_MS) {
    status = "idle";
    loading = null;
  }
  return status;
}

/** Start loading the sprite once; every caller shares the same promise. */
export function loadNarrationSprite(): Promise<boolean> {
  spriteStatus(); // lets a failure older than the retry delay clear itself
  if (loading === null) {
    status = "loading";
    loading = loadSprite();
  }
  return loading;
}

/** True only when the sprite is loaded and holds a clip for this line id. */
export function spriteHasLine(id: string): boolean {
  return loaded !== null && Object.hasOwn(loaded.manifest, id);
}

/** How long a clip lasts in milliseconds, or null when it is not in the loaded sprite. */
export function spriteLineDurationMs(id: string): number | null {
  if (loaded === null || !Object.hasOwn(loaded.manifest, id)) return null;
  return loaded.manifest[id][1];
}

/** Play a clip from the sprite; false when it is not loaded or has no such line. */
export function playSpriteLine(id: string): boolean {
  if (loaded === null || !Object.hasOwn(loaded.manifest, id)) return false;
  loaded.howl.stop();
  loaded.howl.play(id);
  return true;
}

/** Stop any clip that is playing. */
export function stopSprite(): void {
  loaded?.howl.stop();
}

/** Drop the loaded sprite and its object URL (tests, and a hard reset). */
export function resetNarrationSprite(): void {
  if (loaded !== null) {
    loaded.howl.unload();
    URL.revokeObjectURL(loaded.objectUrl);
  }
  loaded = null;
  loading = null;
  status = "idle";
}
