import { describe, expect, it } from "vitest";
import { createFrameCache, MAX_HELD_FRAMES } from "./registry";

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
});
