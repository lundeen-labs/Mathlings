/**
 * Lazy loading of each animal's art. Every animal is its own chunk (a dynamic import), so the app
 * entry only carries the rig engine and an animal's drawing arrives the first time it is shown.
 * Loaded rigs are cached, so a second character of the same animal renders at once.
 */

import { useEffect, useState } from "react";
import type { AnimalId, Rig } from "./types";

type Loader = () => Promise<{ default: Rig }>;

export const RIG_LOADERS: Record<AnimalId, Loader> = {
  newton: () => import("./animals/newton"),
  beaker: () => import("./animals/beaker"),
  rhythm: () => import("./animals/rhythm"),
  atlas: () => import("./animals/atlas"),
  pixel: () => import("./animals/pixel"),
  palette: () => import("./animals/palette"),
  zen: () => import("./animals/zen"),
  echo: () => import("./animals/echo"),
  sage: () => import("./animals/sage"),
  journey: () => import("./animals/journey"),
};

const loaded = new Map<AnimalId, Rig>();
const pending = new Map<AnimalId, Promise<Rig>>();

export function loadRig(id: AnimalId): Promise<Rig> {
  const ready = loaded.get(id);
  if (ready) return Promise.resolve(ready);
  let request = pending.get(id);
  if (!request) {
    request = RIG_LOADERS[id]().then((module) => {
      loaded.set(id, module.default);
      pending.delete(id);
      return module.default;
    });
    pending.set(id, request);
  }
  return request;
}

/** The rig for `id` once its chunk has arrived (undefined until then). */
export function useRig(id: AnimalId): Rig | undefined {
  const [rig, setRig] = useState<Rig | undefined>(() => loaded.get(id));
  useEffect(() => {
    let live = true;
    const ready = loaded.get(id);
    if (ready) {
      setRig(ready);
      return;
    }
    loadRig(id).then(
      (r) => {
        if (live) setRig(r);
      },
      () => {
        // A failed chunk load (offline before the service worker cached it) leaves the space empty;
        // the next mount retries.
        pending.delete(id);
      },
    );
    return () => {
      live = false;
    };
  }, [id]);
  return rig?.id === id ? rig : undefined;
}
