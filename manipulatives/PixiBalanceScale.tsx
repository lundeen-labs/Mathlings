import { useCallback } from "react";
import { Application, extend } from "@pixi/react";
import { Container, Graphics, Text } from "pixi.js";
import type { Graphics as PixiGraphics } from "pixi.js";
import {
  BEAM_H,
  BEAM_HALF,
  DISC_R,
  FLOOR_Y,
  FULCRUM_HALF_W,
  PAN_DROP,
  PAN_H,
  PAN_HALF_W,
  PIVOT_X,
  PIVOT_Y,
  SCENE_H,
  SCENE_W,
  beamTilt,
  discPositions,
  type BalanceSpec,
} from "./balanceLayout";

// Register the Pixi classes used as JSX. extend() is idempotent; keeping it in
// this lazily-imported module means the react-reconciler graph is only pulled
// in when the WebGL path actually renders.
extend({ Container, Graphics, Text });

const BEAM_COLOR = 0x374151; // slate — paired with the text balance-state cue (color is never the only signal)
const FULCRUM_COLOR = 0x9ca3af;
const PAN_COLOR = 0x4f46e5; // indigo
const KNOWN_DISC = 0x0072b2; // Wong blue — known pan
const CHILD_DISC = 0xe69f00; // Wong orange — child-built pan (distinct hue AND distinct pan side + label)
const FLOOR_COLOR = 0xd1d5db;

/** One pan plate plus its stacked weight discs, drawn in beam-end local space. */
function Pan({ count, discColor }: { count: number; discColor: number }) {
  const drawPlate = useCallback((g: PixiGraphics) => {
    g.clear();
    // hanger line from beam end down to the plate
    g.moveTo(0, 0).lineTo(0, PAN_DROP).stroke({ width: 2, color: BEAM_COLOR });
    g.roundRect(-PAN_HALF_W, PAN_DROP - PAN_H / 2, PAN_HALF_W * 2, PAN_H, 4).fill(PAN_COLOR);
  }, []);

  const drawDiscs = useCallback(
    (g: PixiGraphics) => {
      g.clear();
      for (const { x, y } of discPositions(count)) {
        g.circle(x, PAN_DROP + y, DISC_R).fill(discColor);
        g.circle(x, PAN_DROP + y, DISC_R).stroke({ width: 1, color: 0xffffff });
      }
    },
    [count, discColor],
  );

  return (
    <pixiContainer>
      <pixiGraphics draw={drawPlate} />
      <pixiGraphics draw={drawDiscs} />
    </pixiContainer>
  );
}

export interface PixiBalanceScaleProps {
  spec: BalanceSpec;
  reducedMotion: boolean;
  childCount: number;
}

/**
 * WebGL render path for the pan balance. `<Application>` owns the Pixi
 * `Application` lifecycle (init + destroy) — we never call `Application.init()`
 * in a bare effect, which keeps it safe under React 19 StrictMode double-mount.
 *
 * The beam rotates toward the heavier pan and sits level when the counts match.
 * `reducedMotion` snaps to the final angle (no entrance easing); it never
 * affects which side is heavier or the committed answer.
 */
export default function PixiBalanceScale({ spec, childCount }: PixiBalanceScaleProps) {
  // Known pan weight is fixed; the child builds the missing pan.
  const leftCount = spec.missing === "left" ? childCount : spec.shownValue;
  const rightCount = spec.missing === "right" ? childCount : spec.shownValue;
  const tilt = beamTilt(leftCount, rightCount);

  const leftIsChild = spec.missing === "left";

  const drawFulcrum = useCallback((g: PixiGraphics) => {
    g.clear();
    g.moveTo(PIVOT_X, PIVOT_Y)
      .lineTo(PIVOT_X - FULCRUM_HALF_W, FLOOR_Y)
      .lineTo(PIVOT_X + FULCRUM_HALF_W, FLOOR_Y)
      .lineTo(PIVOT_X, PIVOT_Y)
      .fill(FULCRUM_COLOR);
    g.moveTo(PIVOT_X - SCENE_W / 2 + 10, FLOOR_Y)
      .lineTo(PIVOT_X + SCENE_W / 2 - 10, FLOOR_Y)
      .stroke({ width: 4, color: FLOOR_COLOR });
  }, []);

  const drawBeam = useCallback((g: PixiGraphics) => {
    g.clear();
    g.roundRect(-BEAM_HALF, -BEAM_H / 2, BEAM_HALF * 2, BEAM_H, 5).fill(BEAM_COLOR);
    g.circle(0, 0, 7).fill(FULCRUM_COLOR);
  }, []);

  return (
    <Application width={SCENE_W} height={SCENE_H} backgroundAlpha={0} antialias>
      <pixiGraphics draw={drawFulcrum} />
      {/* Beam pivots about the fulcrum apex; pans hang from the beam ends. */}
      <pixiContainer x={PIVOT_X} y={PIVOT_Y} rotation={tilt}>
        <pixiGraphics draw={drawBeam} />
        <pixiContainer x={-BEAM_HALF}>
          <Pan count={leftCount} discColor={leftIsChild ? CHILD_DISC : KNOWN_DISC} />
        </pixiContainer>
        <pixiContainer x={BEAM_HALF}>
          <Pan count={rightCount} discColor={leftIsChild ? KNOWN_DISC : CHILD_DISC} />
        </pixiContainer>
      </pixiContainer>
    </Application>
  );
}
