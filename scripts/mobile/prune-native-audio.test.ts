import { describe, it, expect, afterEach } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pruneNativeAudio, soundscapeEnabled } from "./prune-native-audio.mjs";

let root = "";

/** Write a file of n bytes under the temp root, making its folders. */
function put(path: string, bytes = 10): void {
  const full = join(root, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, Buffer.alloc(bytes));
}

const ANDROID = "android/app/src/main/assets/public/audio";
const IOS = "ios/App/App/public/audio";

afterEach(() => {
  if (root) rmSync(root, { recursive: true, force: true });
});

describe("pruneNativeAudio", () => {
  it("keeps Opus on Android and MP3 + AAC on iOS: each app drops the other narration and music encoding", () => {
    root = mkdtempSync(join(tmpdir(), "prune-"));
    for (const base of [ANDROID, IOS]) {
      put(`${base}/narration.webm`, 100);
      put(`${base}/narration.mp3`, 200);
      put(`${base}/narration.json`);
      put(`${base}/music/manifest.json`);
      put(`${base}/music/reef/bed.1a2b3c4d.webm`, 30);
      put(`${base}/music/reef/bed.1a2b3c4d.m4a`, 40);
      put(`${base}/music/world/reward.0123abcd.webm`, 5);
      put(`${base}/music/world/reward.0123abcd.m4a`, 6);
    }
    const lines: string[] = [];
    const removed = pruneNativeAudio(root, (line) => lines.push(line), true); // the soundscape switched on

    expect(existsSync(join(root, ANDROID, "narration.webm"))).toBe(true);
    expect(existsSync(join(root, ANDROID, "narration.mp3"))).toBe(false);
    expect(existsSync(join(root, ANDROID, "music/reef/bed.1a2b3c4d.webm"))).toBe(true);
    expect(existsSync(join(root, ANDROID, "music/reef/bed.1a2b3c4d.m4a"))).toBe(false);
    expect(existsSync(join(root, ANDROID, "music/world/reward.0123abcd.m4a"))).toBe(false);
    expect(existsSync(join(root, ANDROID, "music/manifest.json"))).toBe(true);

    expect(existsSync(join(root, IOS, "narration.mp3"))).toBe(true);
    expect(existsSync(join(root, IOS, "narration.webm"))).toBe(false);
    expect(existsSync(join(root, IOS, "music/reef/bed.1a2b3c4d.m4a"))).toBe(true);
    expect(existsSync(join(root, IOS, "music/reef/bed.1a2b3c4d.webm"))).toBe(false);
    expect(existsSync(join(root, IOS, "narration.json"))).toBe(true);

    expect(removed.map((r) => [r.platform, r.files.length, r.bytes])).toEqual([
      ["android", 3, 200 + 40 + 6],
      ["ios", 3, 100 + 30 + 5],
    ]);
    expect(lines.every((line) => /removed 3 files/.test(line))).toBe(true);
  });

  it("leaves every music file out of both apps while the soundscape is switched off (no app can play it yet)", () => {
    root = mkdtempSync(join(tmpdir(), "prune-"));
    for (const base of [ANDROID, IOS]) {
      put(`${base}/narration.webm`, 100);
      put(`${base}/narration.mp3`, 200);
      put(`${base}/music/manifest.json`, 7);
      put(`${base}/music/reef/bed.1a2b3c4d.webm`, 30);
      put(`${base}/music/reef/bed.1a2b3c4d.m4a`, 40);
    }
    const lines: string[] = [];
    const removed = pruneNativeAudio(root, (line) => lines.push(line), false);
    for (const base of [ANDROID, IOS]) expect(existsSync(join(root, base, "music"))).toBe(false);
    expect(existsSync(join(root, ANDROID, "narration.webm"))).toBe(true); // narration is unaffected
    expect(existsSync(join(root, IOS, "narration.mp3"))).toBe(true);
    expect(removed.map((r) => [r.platform, r.files.length, r.bytes])).toEqual([
      ["android", 4, 200 + 7 + 30 + 40],
      ["ios", 4, 100 + 7 + 30 + 40],
    ]);
    expect(lines.every((line) => /all music/.test(line))).toBe(true);
  });

  it("reads the soundscape switch from core/constants.ts, and treats a missing one as off", () => {
    root = mkdtempSync(join(tmpdir(), "prune-"));
    expect(soundscapeEnabled(root)).toBe(false); // no constants file
    put("core/constants.ts");
    writeFileSync(join(root, "core/constants.ts"), "export const SOUNDSCAPE_FEATURE_ENABLED: boolean = true; // on\n");
    expect(soundscapeEnabled(root)).toBe(true);
    writeFileSync(join(root, "core/constants.ts"), "export const SOUNDSCAPE_FEATURE_ENABLED: boolean = false;\n");
    expect(soundscapeEnabled(root)).toBe(false);
  });

  it("is safe on a tree with no native platforms, or already pruned", () => {
    root = mkdtempSync(join(tmpdir(), "prune-"));
    const lines: string[] = [];
    expect(pruneNativeAudio(root, (line) => lines.push(line))).toEqual([]);
    expect(lines).toHaveLength(2);
    put(`${ANDROID}/narration.webm`);
    expect(pruneNativeAudio(root, () => {})).toEqual([{ platform: "android", files: [], bytes: 0 }]);
  });
});
