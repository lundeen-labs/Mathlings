/**
 * The game pieces rendered in Blender (`scripts/blender/`, docs/product/piece-art-pipeline.md): cel-shaded,
 * ink-outlined WebP sprites under `public/sprites/pieces/<family>/`, listed by one manifest per family in
 * `game/piece-sprites/<family>.json`. They are plain static files, so the same art serves the browser,
 * the installed desktop PWA (precached by the service worker's `sprites/**\/*.webp` glob) and the
 * Capacitor apps (bundled from dist/), with no 3D runtime.
 *
 * Only the CONCRETE tier draws these; the pictorial tier keeps its plain marks. Every sprite is
 * decorative: the piece's accessible name and its 56 px target belong to the button around it, and no
 * numeral is ever baked into an image (the app draws numbers as live text over the art).
 */

import type { CSSProperties } from "react";

/** One asset as `scripts/blender/build.py` writes it. */
interface PieceManifestEntry {
  /** The largest size the app draws the piece, CSS px; the files are this times their density. */
  w: number;
  h: number;
  /** "base" first, then any extra states ("lit", ...). */
  states: string[];
  densities: number[];
  /** state -> density -> path under public/ (and so under BASE_URL). */
  files: Record<string, Record<string, string>>;
}

const MANIFESTS = import.meta.glob<Record<string, PieceManifestEntry>>("./piece-sprites/*.json", {
  eager: true,
  import: "default",
});

/** Every asset by id. Ids are global across families (`build.py` refuses a clash). */
const ENTRIES: ReadonlyMap<string, PieceManifestEntry> = new Map(
  Object.values(MANIFESTS).flatMap((manifest) => Object.entries(manifest)),
);

export interface PieceSprite {
  /** Built on BASE_URL, so Capacitor and sub-path deploys resolve it like every other sprite. */
  url: string;
  /** The art's box at its largest display size, CSS px (its aspect ratio). */
  w: number;
  h: number;
}

/**
 * The sprite for a piece, or undefined when it has not been rendered (callers keep their SVG then).
 * `state` picks a variant such as "lit"; an unknown state is undefined too, never a silent stand-in.
 * The densest file is returned: SVG `<image>` has no srcset, and 2x covers every board scale.
 */
export function pieceSprite(id: string, state?: string): PieceSprite | undefined {
  const entry = ENTRIES.get(id);
  const files = entry?.files[state ?? "base"];
  if (!entry || !files) return undefined;
  const density = Math.max(...Object.keys(files).map(Number));
  return { url: `${import.meta.env.BASE_URL}${files[String(density)]}`, w: entry.w, h: entry.h };
}

/** Never a long-press "save image" menu, a text selection or a native drag ghost on a game piece. */
const INERT: CSSProperties = { pointerEvents: "none", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" };

/**
 * A piece sprite inside an SVG scene: an `<image>` sized in scene units, fitted to its box without
 * distortion. Decorative (aria-hidden); renders nothing when the sprite does not exist.
 */
export function SpriteImage({
  id,
  state,
  x = 0,
  y = 0,
  width,
  height,
  preserveAspectRatio = "xMidYMid meet",
}: {
  id: string;
  state?: string;
  x?: number;
  y?: number;
  width: number;
  height: number;
  preserveAspectRatio?: string;
}) {
  const sprite = pieceSprite(id, state);
  if (!sprite) return null;
  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: an SVG <image> has no tabindex and takes no focus; it is decorative art inside the piece's own button, so hiding it from assistive tech is correct.
    <image
      href={sprite.url}
      x={x}
      y={y}
      width={width}
      height={height}
      preserveAspectRatio={preserveAspectRatio}
      aria-hidden="true"
      style={INERT}
    />
  );
}

/**
 * A piece sprite in HTML: an `<img>` with its width and height set (no layout shift while it loads),
 * decoded off the main thread, never draggable. Decorative (alt="" and aria-hidden); renders nothing
 * when the sprite does not exist. Width and height default to the asset's CSS box.
 */
export function SpriteImg({
  id,
  state,
  width,
  height,
  className,
  style,
}: {
  id: string;
  state?: string;
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const sprite = pieceSprite(id, state);
  if (!sprite) return null;
  return (
    <img
      src={sprite.url}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      width={width ?? sprite.w}
      height={height ?? sprite.h}
      className={className}
      style={{ display: "block", objectFit: "contain", ...INERT, ...style }}
    />
  );
}
