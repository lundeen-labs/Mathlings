/**
 * The scenery behind an activity's board: the region's own illustrated jungle scene from Tyler's
 * spec (Banana Grove's banana trees, Lily Pond's water lilies, Tower Cliffs' bamboo cliffs, Seesaw
 * River's stepping stones), stepping through the spec's 4 sunbeam frames, with the spec's 6-frame
 * hanging leaves in the top corners.
 *
 * A soft white wash sits over the middle of the scene, where the pieces and their ink captions are,
 * so text on the board keeps its contrast while the jungle shows at the edges. Purely decorative
 * (aria-hidden, behind the pieces, no pointer events). When motion is off every frame holds.
 */

import { REGION_VARIANT, SUNBEAM_FRAMES, SUNBEAM_MS, SpriteLoop } from "./environment";
import { useLoopSrc, useSequenceFrame } from "./environment/SpriteLoop";
import type { JungleRegionId } from "./guides";

export default function JungleBackdrop({ region, motion }: { region: JungleRegionId; motion: boolean }) {
  const still = !motion;
  const n = useSequenceFrame(SUNBEAM_FRAMES, SUNBEAM_MS, true, still, 1);
  const src = useLoopSrc(REGION_VARIANT[region], SUNBEAM_FRAMES, n, still);
  return (
    <div
      aria-hidden="true"
      data-testid="board-backdrop"
      data-region={region}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}
    >
      {src && (
        <img
          src={src}
          alt=""
          draggable={false}
          data-frame={n}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse 62% 70% at 50% 55%, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.78) 55%, rgba(255,255,255,0.18) 100%)",
        }}
      />
      <SpriteLoop name="leaves" still={still} style={{ position: "absolute", left: -12, top: -10, width: 170, height: "auto" }} />
      <SpriteLoop
        name="leaves"
        still={still}
        offset={2500}
        style={{ position: "absolute", right: -12, top: -10, width: 150, height: "auto", transform: "scaleX(-1)" }}
      />
    </div>
  );
}
