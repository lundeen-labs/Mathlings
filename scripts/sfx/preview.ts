/**
 * Renders every land's sound effects to WAV files, measures them with ffmpeg's EBU R128 meter (the independent
 * cross-check of audio/sfx/loudness.ts, spec 4.3: within 1 LU) and draws a spectrogram of each land's set with sox,
 * tiled into one contact sheet to look at (docs/plans/specs/audio-music-sfx.md section 4.3). Nobody who built this
 * can hear: the sheet and the numbers are what was checked, and Tyler must listen (spec 4.4).
 *
 * Output (gitignored), in scripts/sfx/out/:
 *   <land>.wav          the land's set in order: tap, page, pickup, snap 1-10, return, correct, try again,
 *                       travel, the land's guides' stings, then the calm versions
 *   <land>.png          its spectrogram (sox)
 *   sheet.png           every land's spectrogram, tiled (Pillow)
 *   single/*.wav        each effect alone with 0.5 s of silence either side (what ffmpeg measures)
 *   measure.json        per land and effect: our momentary max, ffmpeg's, the difference, sample peak, length
 *
 * Run:  npx tsx scripts/sfx/preview.ts      (npm run sfx:preview)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SOUND_LANDS, type SfxEvent, type SoundLandId } from "../../audio/soundIds";
import { sfxFor } from "../../audio/sfx/recipes";
import { renderRecipe } from "../../audio/sfx/render";
import { audibleLengthSec, momentaryMaxLufs, samplePeakDb } from "../../audio/sfx/loudness";
import { STINGS } from "../../audio/sfx/stings";
import type { CastId } from "../../game/characters/types";
import type { SfxContext } from "../../audio/sfx/types";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "scripts/sfx/out");
const SINGLE = join(OUT, "single");
const RATE = 48000;

/** A stereo 16-bit WAV. */
function wav(path: string, channels: readonly Float32Array[]): void {
  const n = channels[0].length;
  const data = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i += 1) {
    for (let c = 0; c < 2; c += 1) {
      const v = Math.max(-1, Math.min(1, channels[c][i]));
      data.writeInt16LE(Math.round(v * 32767), (i * 2 + c) * 2);
    }
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([header, data]));
}

function silence(seconds: number): Float32Array[] {
  const n = Math.round(seconds * RATE);
  return [new Float32Array(n), new Float32Array(n)];
}

function concat(parts: readonly Float32Array[][]): Float32Array[] {
  const n = parts.reduce((a, p) => a + p[0].length, 0);
  const out = [new Float32Array(n), new Float32Array(n)];
  let at = 0;
  for (const p of parts) {
    out[0].set(p[0], at);
    out[1].set(p[1], at);
    at += p[0].length;
  }
  return out;
}

/** ffmpeg's momentary maximum (LUFS) of a file, from the ebur128 filter's 100 ms log lines. */
function ffmpegMomentaryMax(path: string): number {
  const run = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" });
  let best = Number.NEGATIVE_INFINITY;
  for (const m of (run.stderr ?? "").matchAll(/ M:\s*(-?[\d.]+)/g)) best = Math.max(best, Number(m[1]));
  return best;
}

interface Row { land: SoundLandId; effect: string; ours: number; ffmpeg: number; delta: number; peakDb: number; lengthMs: number }

const EVENTS: readonly { event: SfxEvent; label: string; ctx?: Partial<SfxContext> }[] = [
  { event: "tap", label: "tap" },
  { event: "page", label: "page" },
  { event: "pickup", label: "pickup" },
  ...Array.from({ length: 10 }, (_, i) => ({ event: "snap" as const, label: `snap${i + 1}`, ctx: { count: i + 1 } })),
  { event: "return", label: "return" },
  { event: "correct", label: "correct" },
  { event: "tryAgain", label: "tryAgain" },
  { event: "travel", label: "travel" },
];

mkdirSync(SINGLE, { recursive: true });
const rows: Row[] = [];
for (const land of SOUND_LANDS) {
  const sequence: Float32Array[][] = [];
  const guides = Object.entries(STINGS).filter(([, s]) => s.land === land);
  const items = [
    ...EVENTS.map((e) => ({ ...e, calm: false })),
    ...guides.map(([cast]) => ({ event: "guide" as const, label: `guide-${cast}`, ctx: { cast: cast as CastId }, calm: false })),
    ...EVENTS.filter((e) => ["snap5", "return", "correct", "tryAgain", "travel"].includes(e.label)).map((e) => ({ ...e, label: `calm-${e.label}`, calm: true })),
  ];
  for (const item of items) {
    const recipe = sfxFor(item.event, { land, calm: item.calm, variant: 0, ...item.ctx });
    if (!recipe) continue;
    const ch = renderRecipe(recipe, RATE);
    sequence.push(ch, silence(0.45));
    const file = join(SINGLE, `${land}-${item.label}.wav`);
    wav(file, concat([silence(0.5), ch, silence(0.5)]));
    const ours = momentaryMaxLufs(ch, RATE);
    const theirs = ffmpegMomentaryMax(file);
    rows.push({ land, effect: item.label, ours: +ours.toFixed(2), ffmpeg: theirs, delta: +(theirs - ours).toFixed(2), peakDb: +samplePeakDb(ch).toFixed(1), lengthMs: Math.round(audibleLengthSec(ch, RATE, -60) * 1000) });
  }
  const setPath = join(OUT, `${land}.wav`);
  wav(setPath, concat(sequence));
  execFileSync("sox", [setPath, "-n", "remix", "1", "rate", "24k", "spectrogram", "-x", "1400", "-y", "257", "-z", "90", "-t", `${land}: tap page pickup snap1-10 return correct tryAgain travel stings | calm`, "-o", join(OUT, `${land}.png`)]);
}
writeFileSync(join(OUT, "measure.json"), `${JSON.stringify(rows, null, 1)}\n`);
execFileSync("python3", ["-c", `
import glob, os
from PIL import Image
out = ${JSON.stringify(OUT)}
files = [os.path.join(out, f"{l}.png") for l in ${JSON.stringify([...SOUND_LANDS])}]
ims = [Image.open(f).convert("RGB") for f in files]
w = max(i.width for i in ims); h = sum(i.height for i in ims)
sheet = Image.new("RGB", (w, h), "white")
y = 0
for i in ims:
    sheet.paste(i, (0, y)); y += i.height
sheet.save(os.path.join(out, "sheet.png"))
`]);
const worst = rows.reduce((a, r) => (Math.abs(r.delta) > Math.abs(a.delta) ? r : a), rows[0]);
console.log(`sfx preview: ${rows.length} effects in ${SOUND_LANDS.length} lands written to scripts/sfx/out/.`);
console.log(`largest ffmpeg vs ours difference: ${worst.delta} LU (${worst.land} ${worst.effect}); loudest sample peak ${Math.max(...rows.map((r) => r.peakDb))} dBFS.`);
