/**
 * Rendered piece art for Hammock Hollow and Jaguar Rocks, with the hand-drawn SVG as the fallback.
 *
 * The cel-shaded WebP pieces come from the Blender pipeline (scripts/blender/, game/pieceSprites.ts on the
 * main line). Until those renders ship for these two areas, every id below resolves to nothing and the SVG
 * drawing is shown; once a render exists, its URL goes in `AREA_SPRITES` (or `areaSpriteUrl` reads it from
 * the pipeline's table) and the board draws the image in the same box. The art is decorative either way
 * (the Stage's SVG layer and the quick-look picture are aria-hidden; the words carry the meaning).
 */

import type { ReactNode } from "react";

/**
 * Every piece these boards draw, by id and state. Sizes are scene px (the box the art fills).
 *   hammock          280 x 120  Zen's striped hammock, the bond's whole (empty; holding pieces is the same art)
 *   hammock-trees    440 x 300  the two trunks and ropes it hangs from
 *   leaf-nest        190 x 70   a woven nest with a leaf rim, a bond's part
 *   vine             (path)     the vines that join the whole to the parts
 *   bond-tag         44 x 44    a wooden numeral tag; states: known, missing (dashed), filled
 *   rock-die         210 x 210  Sage's flat rock die
 *   rosette          40 x 40    a jaguar spot, the die's pip
 *   paw-print        46 x 46    a paw print in the sand
 *   firefly          44 x 44    a glowing firefly; the frame it sits in is `firefly-frame` (310 x 132)
 *   hand             120 x 170  an open hand; states: finger up, finger folded (per finger)
 *   berry            34 x 34    a berry; the domino half it rests on is `berry-leaf` (150 x 170)
 *   stone-card       64 x 64    a stone number card; states: idle, pressed, disabled
 */
type AreaSpriteId =
  | "hammock"
  | "hammock-trees"
  | "leaf-nest"
  | "bond-tag"
  | "rock-die"
  | "rosette"
  | "paw-print"
  | "firefly"
  | "firefly-frame"
  | "hand"
  | "berry"
  | "berry-leaf"
  | "stone-card";

/** The renders that have shipped, by id (none yet: the SVG drawings stand in). */
const AREA_SPRITES: Partial<Record<AreaSpriteId, string>> = {};

/** The rendered sprite's URL for a piece, or undefined while only the SVG drawing exists. */
export function areaSpriteUrl(id: AreaSpriteId): string | undefined {
  return AREA_SPRITES[id];
}

/**
 * A piece in scene coordinates: its rendered sprite when one has shipped, else the SVG drawing passed as
 * children. Inputs: the sprite id and the box (x, y, w, h) the art fills.
 */
export function SpriteOr({ id, x, y, w, h, children }: { id: AreaSpriteId; x: number; y: number; w: number; h: number; children: ReactNode }) {
  const url = areaSpriteUrl(id);
  if (url === undefined) return <>{children}</>;
  return <image href={url} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" data-sprite={id} />;
}
