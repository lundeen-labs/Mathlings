/**
 * The jungle world around the activities: the layered parallax backdrop from Tyler's spec, its
 * frame cycles, and the set pieces the screens and the journey map are built from.
 */

export {
  BARK_NUMBER_FRAMES,
  BUBBLING_FRAMES,
  BUTTERFLY_WING_FRAMES,
  environmentCss,
  LEAF_SWAY_FRAMES,
  SUNBEAM_PHASES,
  VINE_LAB_FRAMES,
} from "./frames";
export { JungleBackdrop, type JungleBackdropProps, type JungleVariant, REGION_VARIANT } from "./JungleBackdrop";
export { layerOffset, PARALLAX_REACH, useParallaxCamera } from "./parallax";
export { BananaPlant, Bamboo, Butterfly, CarvedBarkTree, Flower, LilyPad, Rock, Sparkle, VineLab } from "./props";
