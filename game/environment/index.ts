/**
 * The jungle world around the activities: the illustrated backdrop from Tyler's spec with its
 * frame-by-frame sprite overlays, and the parallax camera that slides its layers.
 */

export {
  JUNGLE_VARIANTS,
  JungleBackdrop,
  type JungleBackdropProps,
  type JungleVariant,
  REGION_VARIANT,
  SUNBEAM_FRAMES,
  SUNBEAM_MS,
  sceneUrl,
} from "./JungleBackdrop";
export { layerOffset, PARALLAX_REACH, useParallaxCamera } from "./parallax";
export { JUNGLE_SEQUENCES, jungleFrameUrl, SpriteLoop, sequenceFrame } from "./SpriteLoop";
