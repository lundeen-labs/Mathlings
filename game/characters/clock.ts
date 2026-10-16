/**
 * The time source every character and director reads. In the app it is one shared
 * requestAnimationFrame loop (one rAF for any number of characters on screen); in tests it is a
 * manual clock the test advances step by step, so every frame is reproducible.
 */

import { createContext } from "react";

export interface Clock {
  now(): number;
  /** Call `fn` on every tick with the current time. Returns the unsubscribe. */
  subscribe(fn: (now: number) => void): () => void;
}

function createRafClock(): Clock {
  const listeners = new Set<(now: number) => void>();
  let handle: number | null = null;
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const loop = () => {
    handle = null;
    const t = now();
    for (const fn of [...listeners]) fn(t);
    if (listeners.size > 0) handle = requestAnimationFrame(loop);
  };
  return {
    now,
    subscribe(fn) {
      listeners.add(fn);
      if (handle === null && typeof requestAnimationFrame === "function") handle = requestAnimationFrame(loop);
      return () => {
        listeners.delete(fn);
        if (listeners.size === 0 && handle !== null && typeof cancelAnimationFrame === "function") {
          cancelAnimationFrame(handle);
          handle = null;
        }
      };
    },
  };
}

export const rafClock: Clock = createRafClock();

export interface ManualClock extends Clock {
  /** Move time forward by `ms` and notify every subscriber once. */
  advance(ms: number): void;
}

export function createManualClock(start = 0): ManualClock {
  let t = start;
  const listeners = new Set<(now: number) => void>();
  return {
    now: () => t,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    advance(ms) {
      t += ms;
      for (const fn of [...listeners]) fn(t);
    },
  };
}

export const ClockContext = createContext<Clock>(rafClock);
