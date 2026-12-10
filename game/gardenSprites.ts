/**
 * Where Coral Garden's rendered piece art plugs in. The static pre-rendered WebP piece assets under
 * `public/sprites/pieces/` (`game/pieceSprites.tsx` `pieceSprite()`) hold cel-shaded, ink-outlined
 * pieces, among them the reef's `fish_round`, `fish_long`, `fish_puffer` and `pearl`. Until they are
 * wired here, no sprite is found and every garden piece is drawn by its SVG fallback in `gardenArt.tsx`.
 * To plug the sprites in, return `pieceSprite(GARDEN_SPRITE_ID[key])` from
 * {@link gardenSpriteUrl}; nothing else changes (FishArt draws the image when there is one).
 */

/** The garden's pieces, and the pipeline sprite id each one is drawn as once it ships. */
const GARDEN_SPRITE_ID = {
  clownfish: "fish_round",
  tang: "fish_long",
  puffer: "fish_puffer",
  pearl: "pearl",
} as const;

type GardenSpriteKey = keyof typeof GARDEN_SPRITE_ID;

/** The sprites this build ships, by id. Empty until the Coral Garden sprites are wired. */
const SHIPPED: Readonly<Record<string, string>> = {};

/** The sprite source for a garden piece, or undefined when only the SVG drawing exists. */
export function gardenSpriteUrl(key: GardenSpriteKey): string | undefined {
  return SHIPPED[GARDEN_SPRITE_ID[key]];
}
