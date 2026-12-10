/**
 * Loading of sprite frames, one URL at a time. A character or jungle loop shows as soon as the one
 * frame it needs first is decoded (about 15 KB), and keeps showing its last decoded frame while a
 * newer one arrives, so a swap never flashes an empty image. Animated sprites then decode the rest
 * of their frames in the background when the browser is idle; still sprites (reduced motion, calm
 * mode) fetch only the frames they actually show. The service worker caches fetched sprite frames
 * via a `CacheFirst` runtime route so visits remain fast and offline-ready after first load.
 */

import { useEffect, useState } from "react";
import { allFrames } from "./sprites";
import type { AnimalId } from "./types";

const TESTING = import.meta.env.MODE === "test";

/** Bounded LRU cap for retained decoded `HTMLImageElement` bitmaps so memory stays flat across lands. */
export const MAX_HELD_FRAMES = 256;

export interface FrameCache<T> {
  has(key: string): boolean;
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  readonly size: number;
}

/** Minimal Map-backed O(1) LRU cache preserving insertion order for oldest-entry eviction. */
export function createFrameCache<T>(limit = MAX_HELD_FRAMES): FrameCache<T> {
  const store = new Map<string, T>();
  return {
    has(key: string): boolean {
      const value = store.get(key);
      if (value === undefined) return false;
      store.delete(key);
      store.set(key, value);
      return true;
    },
    get(key: string): T | undefined {
      const value = store.get(key);
      if (value === undefined) return undefined;
      store.delete(key);
      store.set(key, value);
      return value;
    },
    set(key: string, value: T): void {
      if (store.has(key)) store.delete(key);
      else if (store.size >= limit) {
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      store.set(key, value);
    },
    get size(): number {
      return store.size;
    },
  };
}

const pending = new Map<string, Promise<void>>();
/** Bounded LRU hold so recently decoded frames stay warm without leaking unbounded bitmap RAM. */
const held = createFrameCache<HTMLImageElement>(MAX_HELD_FRAMES);

function decode(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  if (typeof img.decode === "function") return img.decode().then(() => img);
  return new Promise((resolve, reject) => {
    img.onload = () => resolve(img);
    img.onerror = reject;
  });
}

export function isDecoded(url: string): boolean {
  return TESTING || held.has(url);
}

/** Fetches and decodes one frame. A frame that fails (offline, not yet cached) is retried next time. */
export function want(url: string): Promise<void> {
  if (isDecoded(url)) return Promise.resolve();
  let request = pending.get(url);
  if (!request) {
    request = decode(url).then((img) => {
      held.set(url, img);
      pending.delete(url);
    });
    request.catch(() => pending.delete(url));
    pending.set(url, request);
  }
  return request;
}

const idle: (cb: () => void) => void =
  typeof window !== "undefined" && "requestIdleCallback" in window
    ? (cb) => window.requestIdleCallback(cb, { timeout: 2000 })
    : (cb) => setTimeout(cb, 200);

const prefetched = new Set<string>();

/** Decodes `urls` in the background, a few at a time, once the browser is idle. */
export function prefetch(key: string, urls: readonly string[]): void {
  if (TESTING || prefetched.has(key)) return;
  prefetched.add(key);
  const queue = urls.filter((u) => !isDecoded(u));
  const next = () => {
    const batch = queue.splice(0, 4);
    if (batch.length === 0) return;
    Promise.allSettled(batch.map(want)).then(() => idle(next));
  };
  idle(next);
}

/** Every frame of an animal, in the background. */
export function prefetchAnimal(id: AnimalId): void {
  prefetch(`animal:${id}`, allFrames(id));
}

/**
 * The URL to draw for `url`: itself once decoded, otherwise the last frame this sprite drew, and
 * `null` before its first frame is ready (the caller holds an empty box of the same size).
 */
export function useShownUrl(url: string): string | null {
  const [shown, setShown] = useState<string | null>(() => (isDecoded(url) ? url : null));
  useEffect(() => {
    if (isDecoded(url)) {
      setShown(url);
      return;
    }
    let live = true;
    want(url).then(
      () => {
        if (live) setShown(url);
      },
      () => {
        // Offline and uncached: draw it anyway so the browser retries it when it can.
        if (live) setShown((prev) => prev ?? url);
      },
    );
    return () => {
      live = false;
    };
  }, [url]);
  return shown;
}
