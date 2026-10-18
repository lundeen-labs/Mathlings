/**
 * Service-worker caching for the narration sprite, chosen at build time from the
 * audio kill switch (`AUDIO_FEATURE_ENABLED` in `core/constants.ts`).
 *
 * Since every animal speaks in its own voice (2026-10-18) the sprite holds 5,213 clips, 5.75 hours:
 * 83 MiB as WebM/Opus and 118 MiB as MP3, and a browser plays exactly one of them. Workbox does not
 * activate a service worker until its whole precache has downloaded, so precaching the sprite would
 * make every install fetch 83 MiB before the app first opens. So:
 *
 *   audio off  nothing narration-related is cached: the feature is silent, and
 *              the sprite must not tax installs for a sound nobody hears.
 *   audio on   the two small manifests (clip offsets, lip-sync mouth shapes) are precached; the
 *              sprite itself, WebM or MP3, is cached the first time it is fetched (the app fetches
 *              it whole on the first spoken line), so narration works offline from then on.
 */
import type { VitePWAOptions } from "vite-plugin-pwa";

type WorkboxOptions = NonNullable<VitePWAOptions["workbox"]>;

/**
 * The app shell: vite-plugin-pwa's default globs, the hashed Atkinson font (so the dyslexia font
 * works offline) and every sprite frame (characters and jungle, about 10 MB, none over 150 KB), so
 * the installed app draws its art offline from the first launch, not only in places already seen.
 */
const APP_SHELL_GLOBS = ["**/*.{js,css,html,woff2}", "sprites/**/*.webp"];

/** The narration sprite in either encoding. */
const SPRITE = /\/audio\/narration\.(webm|mp3)$/;

export function narrationWorkbox(audioEnabled: boolean): WorkboxOptions {
  if (!audioEnabled) return { globPatterns: APP_SHELL_GLOBS };
  return {
    globPatterns: [...APP_SHELL_GLOBS, "audio/narration.json", "audio/narration-mouth.json"],
    runtimeCaching: [
      {
        urlPattern: ({ url }) => SPRITE.test(url.pathname),
        handler: "CacheFirst",
        options: {
          cacheName: "narration-sprite",
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: 1 },
        },
      },
    ],
  };
}
