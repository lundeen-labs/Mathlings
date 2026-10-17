/**
 * Loading of sprite frames, one URL at a time. A character or jungle loop shows as soon as the one
 * frame it needs first is decoded (about 15 KB), and keeps showing its last decoded frame while a
 * newer one arrives, so a swap never flashes an empty image. Animated sprites then decode the rest
 * of their frames in the background when the browser is idle; still sprites (reduced motion, calm
 * mode) fetch only the frames they actually show. The service worker precaches every frame, so all
 * of this is offline once the app is installed.
 */

import { useEffect, useState } from "react";
import { allFrames } from "./sprites";
import type { AnimalId } from "./types";

const TESTING = import.meta.env.MODE === "test";

const decoded = new Set<string>();
const pending = new Map<string, Promise<void>>();
/** Held so decoded frames stay in memory while the app runs. */
const held: HTMLImageElement[] = [];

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
  return TESTING || decoded.has(url);
}

/** Fetches and decodes one frame. A frame that fails (offline, not yet cached) is retried next time. */
export function want(url: string): Promise<void> {
  if (isDecoded(url)) return Promise.resolve();
  let request = pending.get(url);
  if (!request) {
    request = decode(url).then((img) => {
      held.push(img);
      decoded.add(url);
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
