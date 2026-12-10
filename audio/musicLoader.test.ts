import { describe, it, expect, vi } from "vitest";
import { FakeBuffer } from "./fakeAudio";
import { fixtureLand, fixtureManifest } from "./musicFixture";
import {
  DECODE_RATE,
  decodePeakBytes,
  landResidentBytes,
  type MusicLoaderDeps,
  MusicLoader,
  STEADY_BUDGET_BYTES,
  stemIsMono,
  TRANSIENT_BUDGET_BYTES,
} from "./musicLoader";
import { SOUND_LANDS } from "./soundIds";
import { WORLD_PATHS } from "../world/graph";

const manifest = fixtureManifest();

// MUSIC's rendered manifest, once it exists: the memory budgets are checked on the real loop lengths too.
const RENDERED = Object.values(import.meta.glob<{ default: unknown }>("../public/audio/music/manifest.json", { eager: true }))[0]?.default as
  | { sourceRate: number; lands: Partial<Record<(typeof SOUND_LANDS)[number], ReturnType<typeof fixtureLand>>> }
  | undefined;

/** A loader over a fake network: `files` maps a URL suffix to how the server answers. */
function loader(opts: { canPlayOpus?: boolean; answers?: Record<string, number | "html">; decodeFails?: string[]; storage?: Map<string, string>; controlled?: () => boolean } = {}) {
  const fetched: string[] = [];
  const storage = opts.storage ?? new Map<string, string>();
  const decode = vi.fn(async (bytes: ArrayBuffer) => {
    const name = new TextDecoder().decode(bytes);
    if (opts.decodeFails?.some((f) => name.endsWith(f))) throw new Error("undecodable");
    const buffer = new FakeBuffer(2, DECODE_RATE * 25 + 24000, DECODE_RATE); // a 25 s loop with margins at 24 kHz
    buffer.getChannelData(0).fill(0.5);
    buffer.getChannelData(1).fill(0.1);
    return buffer as unknown as AudioBuffer;
  });
  const deps: MusicLoaderDeps = {
    fetch: async (url: string) => {
      fetched.push(url);
      if (url.endsWith("manifest.json")) return new Response(JSON.stringify(manifest), { status: 200 });
      const answer = Object.entries(opts.answers ?? {}).find(([suffix]) => url.endsWith(suffix))?.[1] ?? 200;
      if (answer === "html") return new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } });
      return new Response(url, { status: answer, headers: { "content-type": "audio/webm" } }); // the body is its own URL
    },
    decode,
    makeBuffer: (channels, length, rate) => new FakeBuffer(channels, length, rate) as unknown as AudioBuffer,
    parse: (raw) => raw as typeof manifest,
    baseUrl: "/",
    canPlayOpus: opts.canPlayOpus ?? true,
    storage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => void storage.set(k, v) },
    controlled: opts.controlled,
  };
  return { music: new MusicLoader(deps), fetched, decode, storage };
}

describe("choosing an encoding", () => {
  it("fetches WebM/Opus first where the device plays it, AAC otherwise", async () => {
    const opus = loader();
    await opus.music.loop("reef", "bed");
    expect(opus.fetched.at(-1)).toMatch(/reef\/bed\.0123abcd\.webm$/);
    const aac = loader({ canPlayOpus: false });
    await aac.music.loop("reef", "bed");
    expect(aac.fetched.at(-1)).toMatch(/\.m4a$/);
  });

  it("moves to AAC after a 404, an HTML page in the file's place or a decode error, and remembers it (L5)", async () => {
    for (const failure of [{ answers: { ".webm": 404 } }, { answers: { ".webm": "html" as const } }, { decodeFails: [".webm"] }]) {
      const { music, fetched, storage } = loader(failure);
      expect(await music.loop("jungle", "motif")).not.toBeNull();
      expect(fetched.at(-1)).toMatch(/\.m4a$/);
      expect(storage.get("wonderlings.musicEncoding")).toBe("m4a");
      expect(music.encodings()[0]).toBe("m4a"); // the next stem tries AAC first
    }
  });

  it("returns null, and plays nothing, when every encoding is missing", async () => {
    const { music } = loader({ answers: { ".webm": 404, ".m4a": 404 } });
    expect(await music.loop("jungle", "bed")).toBeNull();
  });
});

describe("decoding", () => {
  it("keeps the bed and motifs mono and the ambience stereo (critique H2), and brackets the loop exactly", async () => {
    const { music } = loader();
    const bed = await music.loop("reef", "bed");
    const ambience = await music.loop("reef", "ambience");
    expect(bed?.buffer.numberOfChannels).toBe(1);
    expect(bed?.buffer.getChannelData(0)[100]).toBeCloseTo(0.3, 6); // the average of the two channels
    expect(ambience?.buffer.numberOfChannels).toBe(2);
    expect(stemIsMono({ area: "shell_beach" })).toBe(true);
    expect(bed?.loopStart).toBeCloseTo(0.5, 9); // 24000 source frames of margin
    expect((bed?.loopEnd ?? 0) - (bed?.loopStart ?? 0)).toBeCloseTo(24, 9); // the reef's whole-second loop
  });

  it("decodes one stem at a time", async () => {
    const { music, decode } = loader();
    let running = 0;
    let most = 0;
    const real = decode.getMockImplementation()!;
    decode.mockImplementation(async (bytes) => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((r) => setTimeout(r, 5));
      running -= 1;
      return real(bytes);
    });
    await Promise.all([music.loop("reef", "bed"), music.loop("reef", "motif"), music.loop("reef", "ambience")]);
    expect(most).toBe(1);
  });

  it("fetches and decodes a stem once, however many ask", async () => {
    const { music, decode } = loader();
    await Promise.all([music.loop("reef", "bed"), music.loop("reef", "bed")]);
    expect(decode).toHaveBeenCalledTimes(1);
  });
});

describe("residency and memory (critique H2)", () => {
  it("keeps only the current land: leaving releases the old land's buffers", async () => {
    const { music } = loader();
    await music.loop("world", "bed");
    await music.loop("reef", "bed");
    const both = music.residentBytes();
    music.keepOnly(new Set(["reef"]));
    expect(music.residentBytes()).toBeLessThan(both);
    expect(music.residentBytes()).toBeGreaterThan(0);
    music.keepOnly(new Set());
    expect(music.residentBytes()).toBe(0);
  });

  it("holds at most 24 MB in every land, with margins, cues and the largest area motif", () => {
    for (const id of SOUND_LANDS) {
      const land = fixtureLand(id);
      const areas = [null, ...Object.keys(land.areas)];
      for (const area of areas) {
        expect(landResidentBytes(land, area, manifest.sourceRate), `${id} ${area}`).toBeLessThanOrEqual(STEADY_BUDGET_BYTES);
      }
    }
  });

  it("holds at most 48 MB while changing land: both lands plus one decode at the source rate", () => {
    const worst = (id: (typeof SOUND_LANDS)[number]) => {
      const land = fixtureLand(id);
      return Math.max(...[null, ...Object.keys(land.areas)].map((a) => landResidentBytes(land, a, manifest.sourceRate)));
    };
    const pairs: [string, string][] = WORLD_PATHS.map((p) => [p.from, p.to]);
    for (const id of SOUND_LANDS) if (id !== "world") pairs.push(["world", id]); // the World map to and from every land
    for (const [a, b] of pairs) {
      const from = a as (typeof SOUND_LANDS)[number];
      const to = b as (typeof SOUND_LANDS)[number];
      const transient = worst(from) + worst(to) + decodePeakBytes(fixtureLand(to));
      expect(transient, `${a} -> ${b}`).toBeLessThanOrEqual(TRANSIENT_BUDGET_BYTES);
    }
  });

  it.skipIf(RENDERED === undefined)("keeps MUSIC's rendered lands inside the same budgets", () => {
    const rendered = RENDERED as NonNullable<typeof RENDERED>;
    const worst = (id: (typeof SOUND_LANDS)[number]) => {
      const land = rendered.lands[id];
      if (!land) return 0;
      return Math.max(...[null, ...Object.keys(land.areas)].map((a) => landResidentBytes(land, a, rendered.sourceRate)));
    };
    for (const id of SOUND_LANDS) expect(worst(id), id).toBeLessThanOrEqual(STEADY_BUDGET_BYTES);
    const pairs: [string, string][] = WORLD_PATHS.map((p) => [p.from, p.to]);
    for (const id of SOUND_LANDS) if (id !== "world") pairs.push(["world", id]);
    for (const [a, b] of pairs) {
      const to = rendered.lands[b as (typeof SOUND_LANDS)[number]];
      const transient = worst(a as (typeof SOUND_LANDS)[number]) + worst(b as (typeof SOUND_LANDS)[number]) + (to ? decodePeakBytes(to) : 0);
      expect(transient, `${a} -> ${b}`).toBeLessThanOrEqual(TRANSIENT_BUDGET_BYTES);
    }
  });
});

describe("offline after the first visit", () => {
  it("asks again, through the service worker once it controls the page, for every file fetched before it did", async () => {
    let controlled = false;
    const { music, fetched } = loader({ controlled: () => controlled });
    await music.loop("jungle", "bed");
    await music.loop("jungle", "ambience");
    await music.cue("jungle", "celebrate");
    expect(await music.recache()).toBe(0); // still no worker in control: nothing to do yet
    controlled = true;
    const before = fetched.length;
    expect(await music.recache()).toBe(3);
    expect(fetched.slice(before).map((u) => u.replace(/^.*\/jungle\//, ""))).toEqual(["bed.0123abcd.webm", "ambience.0123abcd.webm", "celebrate.0123abcd.webm"]);
    expect(await music.recache()).toBe(0); // once each
    await music.loop("jungle", "motif"); // fetched through the worker: its cache has it already
    expect(await music.recache()).toBe(0);
  });

  it("prefetches only the area loops of places that play", async () => {
    const { music, fetched } = loader();
    await music.prefetchAreas("reef", new Set(["shell_beach", "kelp_forest"]));
    const areas = fetched.filter((u) => /\/reef\/(shell_beach|kelp_forest|coral_garden|octopus_cave)\./.test(u));
    expect(areas).toHaveLength(2);
    expect(areas.every((u) => /\/(shell_beach|kelp_forest)\./.test(u))).toBe(true);
  });
});
