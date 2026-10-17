/**
 * Loading of each animal's sprite frames. The first time an animal is shown, every one of its
 * frames is fetched and decoded (the service worker keeps them for offline play), so swapping
 * frames during an animation never waits on the network or flashes an empty image. A second
 * character of the same animal renders at once.
 */

import { useEffect, useState } from "react";
import { allFrames } from "./sprites";
import type { AnimalId } from "./types";

const ready = new Set<AnimalId>();
const pending = new Map<AnimalId, Promise<void>>();
/** Held so decoded frames stay in memory while the app runs. */
const held = new Map<AnimalId, HTMLImageElement[]>();

function decode(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  if (typeof img.decode === "function") return img.decode().then(() => img);
  return new Promise((resolve, reject) => {
    img.onload = () => resolve(img);
    img.onerror = reject;
  });
}

export function loadSprites(id: AnimalId): Promise<void> {
  if (ready.has(id)) return Promise.resolve();
  let request = pending.get(id);
  if (!request) {
    request = Promise.all(allFrames(id).map(decode)).then((imgs) => {
      held.set(id, imgs);
      ready.add(id);
      pending.delete(id);
    });
    request.catch(() => pending.delete(id));
    pending.set(id, request);
  }
  return request;
}

/** Whether `id`'s frames are decoded. In unit tests (no image decoding) it is ready at once. */
export function useSprites(id: AnimalId): boolean {
  const [ok, setOk] = useState(() => ready.has(id) || import.meta.env.MODE === "test");
  useEffect(() => {
    if (ok) return;
    let live = true;
    // A frame that fails to load (offline before the service worker cached it) still lets the
    // animal show; the browser retries the missing image when it is drawn.
    const show = () => {
      if (live) setOk(true);
    };
    loadSprites(id).then(show, show);
    return () => {
      live = false;
    };
  }, [id, ok]);
  return ok;
}
