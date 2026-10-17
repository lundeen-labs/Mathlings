/**
 * Service-worker caching for the narration sprite, chosen at build time from the
 * audio kill switch (`AUDIO_FEATURE_ENABLED` in `core/constants.ts`).
 *
 * The sprite is 38 MiB as WebM/Opus and 55 MiB as MP3, and a browser plays exactly
 * one of them. Workbox does not activate a service worker until its whole precache
 * has downloaded, so precaching both would make every install fetch ~93 MiB (and a
 * failed fetch would also hold back app updates). So:
 *
 *   audio off  nothing narration-related is precached: the feature is silent, and
 *              the sprite must not tax installs for a sound nobody hears.
 *   audio on   the manifest and the WebM (every current Chrome, Edge, Firefox and
 *              Safari 18.4+) are precached, so narration works offline from install.
 *              The MP3, which only older Safari picks, is cached on first use.
 */
import type { VitePWAOptions } from "vite-plugin-pwa";

type WorkboxOptions = NonNullable<VitePWAOptions["workbox"]>;

/**
 * The app shell: vite-plugin-pwa's default globs, the hashed Atkinson font (so the dyslexia font
 * works offline) and every sprite frame (characters and jungle, about 10 MB, none over 150 KB), so
 * the installed app draws its art offline from the first launch, not only in places already seen.
 */
const APP_SHELL_GLOBS = ["**/*.{js,css,html,woff2}", "sprites/**/*.webp"];

/** Workbox refuses to precache a file over 2 MiB unless told otherwise. */
const SPRITE_CAP_BYTES = 64 * 1024 * 1024;

export function narrationWorkbox(audioEnabled: boolean): WorkboxOptions {
  if (!audioEnabled) return { globPatterns: APP_SHELL_GLOBS };
  return {
    globPatterns: [...APP_SHELL_GLOBS, "audio/narration.{json,webm}"],
    maximumFileSizeToCacheInBytes: SPRITE_CAP_BYTES,
    runtimeCaching: [
      {
        urlPattern: ({ url }) => url.pathname.endsWith("/audio/narration.mp3"),
        handler: "CacheFirst",
        options: {
          cacheName: "narration-mp3",
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: 1 },
        },
      },
    ],
  };
}
