/**
 * Loading of sprite frames, one URL at a time. A character or jungle loop shows as soon as the one
 * frame it needs first is decoded (about 15 KB), and keeps showing its last decoded frame while a
 * newer one arrives, so a swap never flashes an empty image. Animated sprites then decode the rest
 * of their frames in the background when the browser is idle; still sprites (reduced motion, calm
 * mode) fetch only the frames they actually show. The service worker caches fetched sprite frames
 * via a `CacheFirst` runtime route so visits remain fast and offline-ready after first load.
 */

import { useEffect, useState } from "react";
import { allFrames, frameUrl, SEQUENCE_FRAMES } from "./sprites";
import type { AnimalId } from "./types";

const TESTING = import.meta.env.MODE === "test";

/** Bounded LRU cap for retained decoded `HTMLImageElement` bitmaps so memory stays flat across lands. */
export const MAX_HELD_FRAMES = 256;

export interface FrameCache<T> {
  has(key: string): boolean;
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  deleteWhere(predicate: (key: string) => boolean): number;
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
    deleteWhere(predicate: (key: string) => boolean): number {
      let removed = 0;
      for (const key of [...store.keys()]) {
        if (predicate(key)) {
          store.delete(key);
          removed++;
        }
      }
      return removed;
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

/** Drops retained decoded bitmaps matching `prefix` (e.g. a land's or animal's asset prefix) to free RAM. */
export function releasePrefix(prefix: string): number {
  return held.deleteWhere((url) => url.startsWith(prefix));
}

const idle: (cb: () => void) => void =
  typeof window !== "undefined" && "requestIdleCallback" in window
    ? (cb) => window.requestIdleCallback(cb, { timeout: 2000 })
    : (cb) => setTimeout(cb, 200);

export interface PrefetchDeps {
  isDecoded: (url: string) => boolean;
  want: (url: string) => Promise<void>;
  schedule: (cb: () => void) => void;
  batchSize?: number;
}

/**
 * Creates a cancellable, ref-counted idle prefetch scheduler. Overlapping callers sharing a key share
 * one queue and only cancel remaining batches once every caller has released; evicted frames can be
 * re-warmed on subsequent calls rather than staying permanently suppressed.
 */
export function createPrefetchScheduler({ isDecoded: checkDecoded, want: fetchFrame, schedule, batchSize = 4 }: PrefetchDeps) {
  const active = new Map<string, { refs: number; cancelled: boolean }>();

  function prefetchQueue(key: string, urls: readonly string[]): () => void {
    const existing = active.get(key);
    if (existing) {
      existing.refs++;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        existing.refs--;
        if (existing.refs <= 0) {
          existing.cancelled = true;
          if (active.get(key) === existing) active.delete(key);
        }
      };
    }

    const queue = urls.filter((u) => !checkDecoded(u));
    if (queue.length === 0) return () => {};

    const entry = { refs: 1, cancelled: false };
    active.set(key, entry);

    const next = () => {
      if (entry.cancelled) return;
      const batch = queue.splice(0, batchSize);
      if (batch.length === 0) {
        if (active.get(key) === entry) active.delete(key);
        return;
      }
      Promise.allSettled(batch.map(fetchFrame)).then(() => {
        if (!entry.cancelled && queue.length > 0) schedule(next);
        else if (active.get(key) === entry) active.delete(key);
      });
    };

    schedule(next);

    let released = false;
    return () => {
      if (released) return;
      released = true;
      entry.refs--;
      if (entry.refs <= 0) {
        entry.cancelled = true;
        if (active.get(key) === entry) active.delete(key);
      }
    };
  }

  return { prefetch: prefetchQueue, activeCount: () => active.size };
}

const defaultPrefetcher = createPrefetchScheduler({ isDecoded, want, schedule: idle });

/** Decodes `urls` in the background, a few at a time, once the browser is idle. Returns a cancel callback. */
export function prefetch(key: string, urls: readonly string[]): () => void {
  if (TESTING) return () => {};
  return defaultPrefetcher.prefetch(key, urls);
}

const PRIORITY_SEQUENCES = ["idle", "blink", "welcome"] as const;

/** Every frame of an animal, prioritising immediate idle/blink/welcome frames, in the background. */
export function prefetchAnimal(id: AnimalId): () => void {
  const immediate: string[] = [];
  for (const seq of PRIORITY_SEQUENCES) {
    const count = SEQUENCE_FRAMES[seq];
    for (let n = 1; n <= count; n++) immediate.push(frameUrl(id, seq, n));
  }
  const ordered = [...new Set([...immediate, ...allFrames(id)])];
  return prefetch(`animal:${id}`, ordered);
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
