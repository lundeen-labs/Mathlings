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

  it("caches the sprite, WebM or MP3, the first time it is fetched", () => {
    const [route] = narrationWorkbox(true).runtimeCaching ?? [];
    expect(route.handler).toBe("CacheFirst");
    const matches = route.urlPattern as (context: { url: URL }) => boolean;
    expect(matches({ url: new URL("https://app.test/audio/narration.mp3") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/base/audio/narration.webm") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/audio/narration.json") })).toBe(false);
    expect(matches({ url: new URL("https://app.test/assets/index.js") })).toBe(false);
  });

  it("precaches the music manifest only, and caches each land's music the first time it plays", async () => {
    const options = narrationWorkbox(true);
    expect(options.globPatterns).toContain("audio/music/manifest.json");
    expect(options.globPatterns?.join(" ")).not.toMatch(/m4a|music\/\*\*/);
    const routes = options.runtimeCaching ?? [];
    expect(routes).toHaveLength(2);
    const music = routes[1];
    expect(music.handler).toBe("CacheFirst");
    expect(music.options?.cacheName).toBe("music");
    expect(music.options?.expiration).toEqual({ maxEntries: 160, purgeOnQuotaError: true });
    const matches = music.urlPattern as (context: { url: URL }) => boolean;
    expect(matches({ url: new URL("https://app.test/audio/music/reef/bed.1a2b3c4d.webm") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/base/audio/music/world/reward.0123abcd.m4a") })).toBe(true);
    expect(matches({ url: new URL("https://app.test/audio/music/manifest.json") })).toBe(false);
    expect(matches({ url: new URL("https://app.test/audio/narration.webm") })).toBe(false);
    // A catch-all page served for a missing file is never kept as music.
    const plugin = music.options?.plugins?.[0] as { cacheWillUpdate: (p: { response: Response }) => Promise<Response | null> };
    const html = new Response("<html></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
    const audio = new Response("bytes", { status: 200, headers: { "content-type": "audio/webm" } });
    expect(await plugin.cacheWillUpdate({ response: html })).toBeNull();
    expect(await plugin.cacheWillUpdate({ response: audio })).toBe(audio);
  });

  it("writes matchers the service worker can run on their own: no outer names", () => {
    for (const route of narrationWorkbox(true).runtimeCaching ?? []) {
      const source = String(route.urlPattern);
      expect(source).not.toMatch(/SPRITE|MUSIC/); // every pattern is written inside its function
      // Run the stringified function in a fresh scope, as the generated worker does.
      const fn = new Function(`return (${source});`)() as (context: { url: URL }) => boolean;
      expect(() => fn({ url: new URL("https://app.test/audio/narration.webm") })).not.toThrow();
    }
  });
});
