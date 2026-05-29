import { useCallback, useEffect, useRef, useState } from "react";
import { Application, extend, useTick } from "@pixi/react";
import { Container, Graphics, Text } from "pixi.js";
import type { Graphics as PixiGraphics } from "pixi.js";
import {
  AXIS_Y,
  MARKER_R,
  TICK_GAP,
  TICK_HALF,
  canvasSize,
  tickX,
  type NumberLineSpec,
} from "./numberLineLayout";

// Register the Pixi classes we use as JSX (`pixiContainer`, `pixiGraphics`, `pixiText`).
// extend() is idempotent; living inside this lazily-imported module means the
// react-reconciler dependency is only pulled in when the WebGL path renders.
extend({ Container, Graphics, Text });

const AXIS_COLOR = 0x374151; // slate — structural, not a state cue
const TICK_COLOR = 0x6b7280;
const MARKER_COLOR = 0xe69f00; // Wong orange; the "jump to N" aria-label carries the same info (color never the only cue)
const HOP_SPEED = 6; // px per tick frame when animating the hop

interface AxisProps {
  max: number;
}

/** The static axis line, tick marks, and numeric labels. */
function Axis({ max }: AxisProps) {
  const drawAxis = useCallback(
    (g: PixiGraphics) => {
      g.clear();
      // horizontal axis
      g.moveTo(tickX(0), AXIS_Y);
      g.lineTo(tickX(max), AXIS_Y);
      g.stroke({ width: 4, color: AXIS_COLOR });
      // tick marks
      for (let n = 0; n <= max; n += 1) {
        const x = tickX(n);
        g.moveTo(x, AXIS_Y - TICK_HALF);
        g.lineTo(x, AXIS_Y + TICK_HALF);
      }
      g.stroke({ width: 2, color: TICK_COLOR });
    },
    [max],
  );

  return (
    <pixiContainer>
      <pixiGraphics draw={drawAxis} />
      {Array.from({ length: max + 1 }, (_, n) => (
        <pixiText
          key={n}
          text={String(n)}
          x={tickX(n)}
          y={AXIS_Y + TICK_HALF + 6}
          anchor={{ x: 0.5, y: 0 }}
          style={{ fill: 0x111827, fontSize: 18, fontWeight: "700" }}
        />
      ))}
    </pixiContainer>
  );
}

interface HitProps {
  n: number;
  onTap: (n: number) => void;
}

/** An invisible, generously sized hit target centered on a tick. */
function TickHit({ n, onTap }: HitProps) {
  const draw = useCallback((g: PixiGraphics) => {
    g.clear();
    // transparent but hit-testable rectangle spanning the tick's tap zone
    g.rect(-TICK_GAP / 2, -AXIS_Y, TICK_GAP, AXIS_Y + 40);
    g.fill({ color: 0xffffff, alpha: 0.001 });
  }, []);

  return (
    <pixiGraphics
      x={tickX(n)}
      y={AXIS_Y}
      draw={draw}
      eventMode="static"
      cursor="pointer"
      onPointerTap={() => onTap(n)}
    />
  );
}

interface MarkerProps {
  pos: number;
  reducedMotion: boolean;
}

/** The hopping marker. Animates its x toward the target tick unless reducedMotion. */
function Marker({ pos, reducedMotion }: MarkerProps) {
  const targetX = tickX(pos);
  const [x, setX] = useState(targetX);
  const ref = useRef<PixiGraphics | null>(null);

  // Snap instantly when reduced motion is requested, or on the first paint.
  useEffect(() => {
    if (reducedMotion) setX(targetX);
  }, [reducedMotion, targetX]);

  useTick(() => {
    if (reducedMotion) return;
    setX((cur) => {
      const dx = targetX - cur;
      if (Math.abs(dx) <= HOP_SPEED) return targetX;
      return cur + Math.sign(dx) * HOP_SPEED;
    });
  });

  const draw = useCallback((g: PixiGraphics) => {
    g.clear();
    g.circle(0, 0, MARKER_R);
    g.fill(MARKER_COLOR);
    g.circle(0, 0, MARKER_R);
    g.stroke({ width: 3, color: 0x000000 });
  }, []);

  const drawX = reducedMotion ? targetX : x;
  return <pixiGraphics ref={ref} x={drawX} y={AXIS_Y} draw={draw} />;
}

export interface PixiNumberLineProps {
  spec: NumberLineSpec;
  reducedMotion: boolean;
  pos: number;
  setPos: (n: number) => void;
}

/**
 * The WebGL render path. `<Application>` owns the Pixi `Application` lifecycle
 * (init + destroy) — we never call `Application.init()` in a bare effect, which
 * is what makes this safe under React 19 StrictMode's double-mount.
 */
export default function PixiNumberLine({ spec, reducedMotion, pos, setPos }: PixiNumberLineProps) {
  const { width, height } = canvasSize(spec.max);
  return (
    <Application width={width} height={height} backgroundAlpha={0} antialias>
      <pixiContainer>
        <Axis max={spec.max} />
        <Marker pos={pos} reducedMotion={reducedMotion} />
        {Array.from({ length: spec.max + 1 }, (_, n) => (
          <TickHit key={n} n={n} onTap={setPos} />
        ))}
      </pixiContainer>
    </Application>
  );
}
