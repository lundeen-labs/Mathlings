import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, matchesGlob, resolve } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { narrationWorkbox } from "../scripts/narration/workbox";
import { SpriteImage, SpriteImg, pieceSprite } from "./pieceSprites";

const ROOT = resolve(__dirname, "..");
const PUBLIC = join(ROOT, "public");
const MANIFEST_DIR = join(ROOT, "game", "piece-sprites");
const PIECES_DIR = join(PUBLIC, "sprites", "pieces");

/** Per-file budget for a 2x sprite, and for the whole pieces folder (every family, every density). */
const MAX_2X_BYTES = 40 * 1024;
const MAX_FOLDER_BYTES = 1.5 * 1024 * 1024;

interface Entry {
  w: number;
  h: number;
  states: string[];
  densities: number[];
  files: Record<string, Record<string, string>>;
}

const families = readdirSync(MANIFEST_DIR)
  .filter((name) => name.endsWith(".json"))
  .map((name) => ({
    family: name.replace(/\.json$/, ""),
    manifest: JSON.parse(readFileSync(join(MANIFEST_DIR, name), "utf8")) as Record<string, Entry>,
  }));

/** Every (id, state, density, path) the manifests list. */
const listed = families.flatMap(({ family, manifest }) =>
  Object.entries(manifest).flatMap(([id, entry]) =>
    Object.entries(entry.files).flatMap(([state, byDensity]) =>
      Object.entries(byDensity).map(([density, path]) => ({ family, id, entry, state, density: Number(density), path })),
    ),
  ),
);

/** A WebP's canvas size from its header (VP8X extended, VP8L lossless or VP8 lossy). */
function webpSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") throw new Error(`${file} is not a WebP`);
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}

function folderBytes(dir: string): number {
  return readdirSync(dir).reduce((sum, name) => {
    const path = join(dir, name);
    return sum + (statSync(path).isDirectory() ? folderBytes(path) : statSync(path).size);
  }, 0);
}

function webpsUnder(dir: string, prefix = ""): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return webpsUnder(path, `${prefix}${name}/`);
    return name.endsWith(".webp") ? [`${prefix}${name}`] : [];
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("piece sprite manifests", () => {
  it("has at least one family, each listing at least one asset", () => {
    expect(families.length).toBeGreaterThan(0);
    for (const { manifest } of families) expect(Object.keys(manifest).length).toBeGreaterThan(0);
  });

  it("gives every asset a whole CSS box, a base state first and a file for every state and density", () => {
    for (const { manifest } of families) {
      for (const [id, entry] of Object.entries(manifest)) {
        expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
        expect(Number.isInteger(entry.w) && Number.isInteger(entry.h)).toBe(true);
        expect(entry.states[0]).toBe("base");
        expect(Object.keys(entry.files).sort()).toEqual([...entry.states].sort());
        for (const byDensity of Object.values(entry.files)) {
          expect(Object.keys(byDensity).map(Number).sort()).toEqual([...entry.densities].sort());
        }
      }
    }
  });

  it("never reuses an asset id across families (pieceSprite looks ids up without the family)", () => {
    const ids = families.flatMap(({ manifest }) => Object.keys(manifest));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every listed file at a WebP under public/sprites/pieces/<family>/", () => {
    for (const { family, path } of listed) {
      expect(path.startsWith(`sprites/pieces/${family}/`)).toBe(true);
      expect(path.endsWith(".webp")).toBe(true);
      expect(statSync(join(PUBLIC, path)).isFile()).toBe(true);
    }
  });

  it("renders each file at exactly the asset's CSS box times its density", () => {
    for (const { entry, density, path } of listed) {
      expect(webpSize(join(PUBLIC, path)), path).toEqual({ width: entry.w * density, height: entry.h * density });
    }
  });

  it("keeps every 2x file under 40 KB and the whole pieces folder under 1.5 MB", () => {
    for (const { density, path } of listed) {
      if (density === 2) expect(statSync(join(PUBLIC, path)).size, path).toBeLessThan(MAX_2X_BYTES);
    }
    expect(folderBytes(PIECES_DIR)).toBeLessThan(MAX_FOLDER_BYTES);
  });

  it("lies inside the service worker's precache, so an installed app draws every piece offline", () => {
    for (const audio of [false, true]) {
      const globs = narrationWorkbox(audio).globPatterns ?? [];
      for (const { path } of listed) expect(globs.some((glob) => matchesGlob(path, glob)), path).toBe(true);
    }
  });

  it("ships no sprite that no manifest lists", () => {
    const shipped = webpsUnder(PIECES_DIR).map((p) => `sprites/pieces/${p}`).sort();
    expect(shipped).toEqual(listed.map((l) => l.path).sort());
  });
});

describe("pieceSprite", () => {
  it("returns the densest file of every asset and state, on the app's base URL", () => {
    vi.stubEnv("BASE_URL", "/wonderlings/"); // a sub-path deploy; Capacitor serves from "/"
    for (const { id, entry, state } of listed) {
      const densest = Math.max(...entry.densities);
      const sprite = pieceSprite(id, state === "base" ? undefined : state);
      expect(sprite).toEqual({ url: `/wonderlings/${entry.files[state][String(densest)]}`, w: entry.w, h: entry.h });
    }
  });

  it("knows nothing of an unrendered piece or an unknown state", () => {
    expect(pieceSprite("no-such-piece")).toBeUndefined();
    const [first] = listed;
    expect(pieceSprite(first.id, "no-such-state")).toBeUndefined();
  });
});

describe("sprite components", () => {
  const [first] = listed;

  it("draws an SVG <image> sized in scene units, hidden from assistive technology", () => {
    vi.stubEnv("BASE_URL", "/");
    const { container } = render(
      <svg aria-hidden="true">
        <SpriteImage id={first.id} x={-13} y={-13} width={26} height={26} />
      </svg>,
    );
    const image = container.querySelector("image");
    expect(image).not.toBeNull();
    expect(image?.getAttribute("href")).toBe(`/${first.entry.files.base[String(Math.max(...first.entry.densities))]}`);
    expect(image?.getAttribute("aria-hidden")).toBe("true");
    expect(image?.getAttribute("width")).toBe("26");
    expect(image?.getAttribute("height")).toBe("26");
    expect(image?.getAttribute("preserveAspectRatio")).toBe("xMidYMid meet");
  });

  it("draws a decorative, undraggable HTML <img> with its size set", () => {
    const { container } = render(<SpriteImg id={first.id} width={40} height={40} />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("alt")).toBe("");
    expect(img?.getAttribute("aria-hidden")).toBe("true");
    expect(img?.getAttribute("draggable")).toBe("false");
    expect(img?.getAttribute("decoding")).toBe("async");
    expect(img?.getAttribute("width")).toBe("40");
    expect(img?.getAttribute("height")).toBe("40");
    expect(img?.style.pointerEvents).toBe("none");
  });

  it("defaults the <img> to the asset's CSS box, and draws nothing for an unrendered piece", () => {
    const { container } = render(<SpriteImg id={first.id} />);
    expect(container.querySelector("img")?.getAttribute("width")).toBe(String(first.entry.w));
    expect(render(<SpriteImg id="no-such-piece" />).container.innerHTML).toBe("");
    expect(
      render(
        <svg aria-hidden="true">
          <SpriteImage id="no-such-piece" width={10} height={10} />
        </svg>,
      ).container.querySelector("image"),
    ).toBeNull();
  });
});
