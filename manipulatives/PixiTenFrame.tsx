import { useCallback, useRef } from "react";
import { Application, extend } from "@pixi/react";
import { Container, Graphics } from "pixi.js";
import type { Graphics as PixiGraphics } from "pixi.js";
import { CELL, canvasSize, cellLayout, type TenFrameSpec } from "./layout";

// Register the Pixi classes we use as JSX (`pixiContainer`, `pixiGraphics`).
// extend() is idempotent; living inside this lazily-imported module means the
// react-reconciler dependency is only pulled in when the WebGL path renders.
extend({ Container, Graphics });

const FILL_COLOR = 0x4f46e5; // indigo — also encoded by aria-pressed in the DOM path (color is never the only cue)
const EMPTY_COLOR = 0xe5e7eb;
const BORDER_COLOR = 0x9ca3af;

interface PixiCellProps {
  index: number;
  on: boolean;
  reducedMotion: boolean;
  onToggle: (index: number) => void;
}

function PixiCell({ index, on, reducedMotion, onToggle }: PixiCellProps) {
  const ref = useRef<PixiGraphics | null>(null);
  const { x, y } = cellLayout(index);

  const draw = useCallback(
    (g: PixiGraphics) => {
      g.clear();
      g.roundRect(0, 0, CELL, CELL, 8);
      g.fill(on ? FILL_COLOR : EMPTY_COLOR);
      g.roundRect(0, 0, CELL, CELL, 8);
      g.stroke({ width: 2, color: BORDER_COLOR });
      // reducedMotion -> render at final state, no entrance tween. Correctness
      // never depends on animation, so the prop only gates the (M2-polish) tween.
      g.alpha = on || reducedMotion ? 1 : 0.95;
    },
    [on, reducedMotion],
  );

  return (
    <pixiGraphics
      ref={ref}
      x={x}
      y={y}
      draw={draw}
      eventMode="static"
      cursor="pointer"
      onPointerTap={() => onToggle(index)}
    />
  );
}

export interface PixiTenFrameProps {
  spec: TenFrameSpec;
  reducedMotion: boolean;
  filled: boolean[];
  toggle: (index: number) => void;
}

/**
 * The WebGL render path. `<Application>` owns the Pixi `Application` lifecycle
 * (init + destroy) — we never call `Application.init()` in a bare effect, which
 * is what makes this safe under React 19 StrictMode's double-mount.
 */
export default function PixiTenFrame({ spec, reducedMotion, filled, toggle }: PixiTenFrameProps) {
  const { width, height } = canvasSize(spec.frames);
  return (
    <Application width={width} height={height} backgroundAlpha={0} antialias>
      <pixiContainer>
        {filled.map((on, i) => (
          <PixiCell key={i} index={i} on={on} reducedMotion={reducedMotion} onToggle={toggle} />
        ))}
      </pixiContainer>
    </Application>
  );
}
