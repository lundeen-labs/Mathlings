import { describe, expect, it, vi } from "vitest";
import { createFrameCache, createPrefetchScheduler, MAX_HELD_FRAMES, releasePrefix } from "./registry";

describe("createFrameCache", () => {
  it("uses 256 as the default bounded frame limit", () => {
    expect(MAX_HELD_FRAMES).toBe(256);
  });

  it("evicts the least-recently-used entry when capacity is reached", () => {
    const cache = createFrameCache<string>(3);
    cache.set("a", "img-a");
    cache.set("b", "img-b");
    cache.set("c", "img-c");
    expect(cache.size).toBe(3);

    // Adding a 4th item evicts "a" (oldest)
    cache.set("d", "img-d");
    expect(cache.size).toBe(3);
    expect(cache.has("a")).toBe(false);
    expect(cache.get("b")).toBe("img-b");
    expect(cache.get("c")).toBe("img-c");
    expect(cache.get("d")).toBe("img-d");
  });

  it("refreshes recency on has() and get() hits before evicting", () => {
    const cache = createFrameCache<number>(3);
    cache.set("first", 1);
    cache.set("second", 2);
    cache.set("third", 3);

    // Touch "first" via has() so "second" becomes the oldest
    expect(cache.has("first")).toBe(true);
    cache.set("fourth", 4);
    expect(cache.has("second")).toBe(false);

    // Order is now [third, first, fourth]; touch "third" via get() so "first" becomes oldest
    expect(cache.get("third")).toBe(3);
    cache.set("fifth", 5);
    expect(cache.has("first")).toBe(false);
    expect(cache.get("third")).toBe(3);
    expect(cache.get("fourth")).toBe(4);
    expect(cache.get("fifth")).toBe(5);
  });

  it("overwrites an existing key without growing beyond capacity", () => {
    const cache = createFrameCache<string>(2);
    cache.set("x", "old");
    cache.set("y", "keep");
    cache.set("x", "new");
    expect(cache.size).toBe(2);
    expect(cache.get("x")).toBe("new");

    // "y" is now oldest since "x" was updated
    cache.set("z", "fresh");
    expect(cache.has("y")).toBe(false);
    expect(cache.get("x")).toBe("new");
    expect(cache.get("z")).toBe("fresh");
  });

  it("deletes matching keys via deleteWhere and returns deleted count", () => {
    const cache = createFrameCache<string>(10);
    cache.set("/sprites/pixel/idle_01.webp", "p1");
    cache.set("/sprites/pixel/idle_02.webp", "p2");
    cache.set("/sprites/atlas/idle_01.webp", "a1");
    expect(cache.deleteWhere((k) => k.startsWith("/sprites/pixel/"))).toBe(2);
    expect(cache.size).toBe(1);
    expect(cache.has("/sprites/pixel/idle_01.webp")).toBe(false);
    expect(cache.has("/sprites/atlas/idle_01.webp")).toBe(true);
    expect(releasePrefix("/sprites/nonexistent/")).toBe(0);
  });
});

describe("createPrefetchScheduler", () => {
  it("cancels pending idle batches when all ref-counted callers release", async () => {
    const callbacks: Array<() => void> = [];
    const wanted: string[] = [];
    const decoded = new Set<string>();
    const scheduler = createPrefetchScheduler({
      isDecoded: (u) => decoded.has(u),
      want: async (u) => {
        wanted.push(u);
        decoded.add(u);
      },
      schedule: (cb) => callbacks.push(cb),
      batchSize: 2,
    });

    const releaseA = scheduler.prefetch("animal:pixel", ["f1", "f2", "f3", "f4"]);
    const releaseB = scheduler.prefetch("animal:pixel", ["f1", "f2", "f3", "f4"]);
    expect(scheduler.activeCount()).toBe(1);

    // First batch runs
    callbacks.shift()?.();
    await vi.waitFor(() => expect(wanted).toEqual(["f1", "f2"]));

    // Releasing only one caller keeps the second caller active
    releaseA();
    expect(scheduler.activeCount()).toBe(1);

    // Releasing the last caller cancels remaining batches before f3/f4 run
    releaseB();
    expect(scheduler.activeCount()).toBe(0);
    while (callbacks.length > 0) callbacks.shift()?.();
    await Promise.resolve();
    expect(wanted).toEqual(["f1", "f2"]);

    // Subsequent call after eviction can re-warm remaining undecoded URLs (never permanently locked out)
    const releaseC = scheduler.prefetch("animal:pixel", ["f1", "f2", "f3", "f4"]);
    callbacks.shift()?.();
    await vi.waitFor(() => expect(wanted).toEqual(["f1", "f2", "f3", "f4"]));
    releaseC();
  });
});
