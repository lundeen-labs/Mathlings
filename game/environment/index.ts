/**
 * The jungle world around the activities: each place's painted scene with its light cycle, and the
 * parallax camera that slides it.
 */

export {
  JUNGLE_VARIANTS,
  JungleBackdrop,
  type JungleBackdropProps,
  type JungleVariant,
  REGION_VARIANT,
  regionVariant,
  SUNBEAM_FRAMES,
  SUNBEAM_MS,
  sceneUrl,
} from "./JungleBackdrop";
export { layerOffset, PARALLAX_REACH, useParallaxCamera } from "./parallax";
export { jungleFrameUrl, sequenceFrame } from "./SpriteLoop";
