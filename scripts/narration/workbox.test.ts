import { describe, it, expect } from "vitest";
import { narrationWorkbox } from "./workbox";

describe("narrationWorkbox", () => {
  it("precaches only the app shell and the art while audio is off, so installs never download the sprite", () => {
    const options = narrationWorkbox(false);
    expect(options.globPatterns).toEqual(["**/*.{js,css,html,woff2}", "sprites/**/*.webp"]);
    expect(options.runtimeCaching).toBeUndefined();
    expect(options.maximumFileSizeToCacheInBytes).toBeUndefined();
  });

  it("precaches the manifest and the WebM sprite, but not the MP3, once audio is on", () => {
    const options = narrationWorkbox(true);
    expect(options.globPatterns).toContain("sprites/**/*.webp");
    expect(options.globPatterns).toContain("audio/narration.{json,webm}");
    expect(options.globPatterns?.join(" ")).not.toContain("mp3");
    // Both sprites are far over workbox's 2 MiB default cap.
    expect(options.maximumFileSizeToCacheInBytes).toBeGreaterThanOrEqual(56 * 1024 * 1024);
  });

  it("caches the MP3 fallback on first use, and nothing else, once audio is on", () => {
    const [route, ...rest] = narrationWorkbox(true).runtimeCaching ?? [];
    expect(rest).toEqual([]);
    expect(route.handler).toBe("CacheFirst");
    const matches = route.urlPattern as (context: { url: URL }) => boolean;
    expect(matches({ url: new URL("https://app.test/audio/narration.mp3") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/base/audio/narration.mp3") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/audio/narration.webm") })).toBe(false);
    expect(matches({ url: new URL("https://app.test/assets/index.js") })).toBe(false);
  });
});
