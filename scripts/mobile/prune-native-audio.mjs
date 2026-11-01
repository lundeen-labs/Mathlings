// Runs after `cap sync`. The web build ships the narration twice (WebM/Opus and MP3) so every
// browser has one it can play. Each native app needs only one: Android's Chromium WebView always
// plays Opus, and iOS 15-16 WKWebView cannot, so iOS keeps the MP3. Dropping the other copy takes
// ~124 MB off the Android app and ~87 MB off the iOS app. audio/sprite.ts falls back to the next
// playable encoding when a file is not bundled.
import { existsSync, rmSync, statSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");
const drops = [
  { platform: "android", file: "android/app/src/main/assets/public/audio/narration.mp3" },
  { platform: "ios", file: "ios/App/App/public/audio/narration.webm" },
];

for (const { platform, file } of drops) {
  const path = resolve(root, file);
  if (!existsSync(path)) {
    console.log(`${platform}: ${file} not present (platform not synced or already pruned)`);
    continue;
  }
  const megabytes = statSync(path).size / 1_000_000;
  rmSync(path);
  console.log(`${platform}: removed ${file} (${megabytes.toFixed(0)} MB)`);
}
