/**
 * Where Toucan Treetops' drawn pieces would come from once static pre-rendered WebP assets ship under
 * `public/sprites/pieces/` (`game/pieceSprites.tsx` `pieceSprite()`). This is the one place the
 * boards ask for a picture: `treetopSpriteUrl(id)` returns the sprite's URL, or undefined to draw the
 * SVG in `game/treetops.tsx`, which stays the fallback (and is what the pictorial and abstract tiers
 * always draw, since those are plain marks).
 *
 * Ids: `treetops/<piece>` for feather, berry, flower, leaf and mango (a piece in the tray, a nest or
 * a basket, 48 to 56 scene px, drawn up to 2x). Once assets ship, point `SHIPPED` at their
 * manifest (or replace this function with its lookup); nothing else changes.
 */

/** The treetops sprites that ship today, by id: none yet, so every board draws its SVG. */
const SHIPPED: Readonly<Record<string, string>> = {};

/** The URL of a treetops sprite, or undefined when it has not been rendered yet. */
export function treetopSpriteUrl(id: string): string | undefined {
  return SHIPPED[id];
}
