import { describe, it, expect } from "vitest";
import { narrationWorkbox } from "./workbox";

describe("narrationWorkbox", () => {
  it("precaches only the app shell and the art while audio is off, so installs never download the sprite", () => {
    const options = narrationWorkbox(false);
    expect(options.globPatterns).toEqual(["**/*.{js,css,html,woff2}", "sprites/**/*.webp"]);
    expect(options.runtimeCaching).toBeUndefined();
  });

  it("precaches the two small manifests once audio is on, and never the 83 MiB sprite", () => {
    const options = narrationWorkbox(true);
    expect(options.globPatterns).toContain("sprites/**/*.webp");
    expect(options.globPatterns).toContain("audio/narration.json");
    expect(options.globPatterns).toContain("audio/narration-mouth.json");
    expect(options.globPatterns?.join(" ")).not.toMatch(/webm|mp3/);
  });

  it("caches the sprite, WebM or MP3, the first time it is fetched, and nothing else", () => {
    const [route, ...rest] = narrationWorkbox(true).runtimeCaching ?? [];
    expect(rest).toEqual([]);
    expect(route.handler).toBe("CacheFirst");
    const matches = route.urlPattern as (context: { url: URL }) => boolean;
    expect(matches({ url: new URL("https://app.test/audio/narration.mp3") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/base/audio/narration.webm") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/audio/narration.json") })).toBe(false);
    expect(matches({ url: new URL("https://app.test/assets/index.js") })).toBe(false);
  });
});
