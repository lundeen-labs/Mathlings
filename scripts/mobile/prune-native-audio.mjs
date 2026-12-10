// Runs after `cap sync`. The web build ships the narration twice (WebM/Opus and MP3) and the music twice
// (WebM/Opus and AAC in M4A) so every browser has one it can play. Each native app needs only one: Android's
// Chromium WebView always plays Opus, and iOS 15-16 WKWebView cannot, so iOS keeps the MP3 narration and the
// M4A music. Dropping the other copy takes ~124 MB off the Android app and ~87 MB off the iOS app for the
// narration, and the other music encoding (about 9 MB of Opus or 14 MB of AAC) off each. audio/sprite.ts and
// audio/musicLoader.ts fall back to the next playable encoding when a file is not bundled.
//
// While the music and sound effects are not signed off (SOUNDSCAPE_FEATURE_ENABLED false in core/constants.ts)
// no native app can play the music: the `?soundscape=1` listening preview needs an address bar, which an app
// has not. Then the whole audio/music folder is left out of both apps (8 MB of Opus on Android, 13 MB of AAC on
// iOS; review 2026-11-29). The web build keeps it for the preview. The engine plays effects only without it.
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Where each platform's copy of the web build lives, and which encodings it does not need. */
const PLATFORMS = [
  { platform: "android", publicDir: "android/app/src/main/assets/public", narration: "narration.mp3", music: ".m4a" },
  { platform: "ios", publicDir: "ios/App/App/public", narration: "narration.webm", music: ".webm" },
];

/** Every file under a folder whose name ends with a suffix. Inputs: the folder and the suffix. */
function filesEndingWith(dir, suffix) {
  if (!existsSync(dir)) return [];
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...filesEndingWith(path, suffix));
    else if (entry.name.endsWith(suffix)) found.push(path);
  }
  return found;
}

/**
 * Whether music and sound effects are switched on for everyone, read from core/constants.ts. Input: the
 * repository root. Returns false when the constant is false or cannot be found (the safe side: no music).
 */
export function soundscapeEnabled(root) {
  try {
    const source = readFileSync(resolve(root, "core", "constants.ts"), "utf8");
    return /export const SOUNDSCAPE_FEATURE_ENABLED(?:\s*:\s*boolean)?\s*=\s*true\b/.test(source);
  } catch {
    return false;
  }
}

/**
 * Remove each native app's unneeded narration and music encodings, and all of the music while the soundscape is
 * switched off. Inputs: the repository root, where to print, and (tests) whether the soundscape is on. Returns
 * what was removed per platform: the files (relative to the root) and their bytes.
 */
export function pruneNativeAudio(root, log = console.log, soundscape = soundscapeEnabled(root)) {
  const removed = [];
  for (const { platform, publicDir, narration, music } of PLATFORMS) {
    const base = resolve(root, publicDir);
    if (!existsSync(base)) {
      log(`${platform}: ${publicDir} not present (platform not synced)`);
      continue;
    }
    const musicDir = join(base, "audio", "music");
    const musicFiles = soundscape ? filesEndingWith(musicDir, music) : filesEndingWith(musicDir, ""); // off: every file
    const targets = [join(base, "audio", narration), ...musicFiles].filter((p) => existsSync(p));
    let bytes = 0;
    const files = [];
    for (const path of targets) {
      bytes += statSync(path).size;
      rmSync(path);
      files.push(relative(root, path));
    }
    if (!soundscape && existsSync(musicDir)) rmSync(musicDir, { recursive: true, force: true }); // the empty folders too
    removed.push({ platform, files, bytes });
    log(
      files.length === 0
        ? `${platform}: nothing to remove (already pruned)`
        : `${platform}: removed ${files.length} file${files.length === 1 ? "" : "s"} (${(bytes / 1_000_000).toFixed(1)} MB): narration ${narration}, ${soundscape ? `music *${music}` : "all music (the soundscape is switched off)"}`,
    );
  }
  return removed;
}

// Run as a script (npm run mobile:sync), not when imported by its test.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  pruneNativeAudio(resolve(import.meta.dirname, "..", ".."));
}
