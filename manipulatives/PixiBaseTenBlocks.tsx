import { useCallback } from "react";
import { Application, extend } from "@pixi/react";
import { Container, Graphics, Text } from "pixi.js";
import type { Graphics as PixiGraphics } from "pixi.js";
import {
  ONES_GROUP_LABEL_Y,
  PAD,
  ROD_H,
  ROD_UNITS,
  ROD_W,
  TRAY_H,
  UNIT,
  UNIT_GAP,
  canvasSize,
  cubeLayout,
  onesGroupX,
  rodLayout,
  type BaseTenSpec,
} from "./baseTenLayout";

// Register the Pixi classes we use as JSX. extend() is idempotent; living inside
// this lazily-imported module means the react-reconciler dependency is only
// pulled in when the WebGL path renders.
extend({ Container, Graphics, Text });

const TENS_COLOR = 0x0072b2; // Wong blue — also encoded by the "ten" text label (color is never the only cue)
const ONES_COLOR = 0xe69f00; // Wong orange — also encoded by the "one" text label
const BORDER_COLOR = 0x1f2937;
const TRAY_BG = 0xe5e7eb;
const TRAY_BORDER = 0x9ca3af;

/** One tens-rod: a vertical stack of 10 unit squares drawn as a single Graphics. */
function PixiRod({ index }: { index: number }) {
  const { x, y } = rodLayout(index);
  const draw = useCallback((g: PixiGraphics) => {
    g.clear();
    for (let u = 0; u < ROD_UNITS; u += 1) {
      const uy = u * (UNIT + UNIT_GAP);
      g.rect(0, uy, ROD_W, UNIT);
      g.fill(TENS_COLOR);
      g.rect(0, uy, ROD_W, UNIT);
      g.stroke({ width: 1.5, color: BORDER_COLOR });
    }
  }, []);
  return <pixiGraphics x={x} y={y} draw={draw} />;
}

/** One ones-cube: a single unit square. */
function PixiCube({ index }: { index: number }) {
  const { x, y } = cubeLayout(index);
  const baseX = onesGroupX();
  const draw = useCallback((g: PixiGraphics) => {
    g.clear();
    g.rect(0, 0, UNIT, UNIT);
    g.fill(ONES_COLOR);
    g.rect(0, 0, UNIT, UNIT);
    g.stroke({ width: 1.5, color: BORDER_COLOR });
  }, []);
  return <pixiGraphics x={baseX + x} y={y} draw={draw} />;
}

interface TrayProps {
  x: number;
  width: number;
  label: string;
  onTap: () => void;
}

/** A tappable tray button drawn in WebGL (mirrors the DOM add/remove controls). */
function PixiTray({ x, width, label, onTap }: TrayProps) {
  const y = PAD + ROD_H + PAD;
  const draw = useCallback(
    (g: PixiGraphics) => {
      g.clear();
      g.roundRect(0, 0, width, TRAY_H, 10);
      g.fill(TRAY_BG);
      g.roundRect(0, 0, width, TRAY_H, 10);
      g.stroke({ width: 2, color: TRAY_BORDER });
    },
    [width],
  );
  return (
    <pixiContainer x={x} y={y} eventMode="static" cursor="pointer" onPointerTap={onTap}>
      <pixiGraphics draw={draw} />
      <pixiText
        text={label}
        x={width / 2}
        y={TRAY_H / 2}
        anchor={0.5}
        style={{ fill: BORDER_COLOR, fontSize: 16, fontWeight: "700" }}
      />
    </pixiContainer>
  );
}

export interface PixiBaseTenBlocksProps {
  spec: BaseTenSpec;
  reducedMotion: boolean;
  tens: number;
  ones: number;
  addTen: () => void;
  removeTen: () => void;
  addOne: () => void;
  removeOne: () => void;
}

/**
 * The WebGL render path. `<Application>` owns the Pixi `Application` lifecycle
 * (init + destroy) — we never call `Application.init()` in a bare effect, which
 * is what makes this safe under React 19 StrictMode's double-mount. `reducedMotion`
 * gates the (M2-polish) place tween only; the built value never depends on it.
 */
export default function PixiBaseTenBlocks({
  tens,
  ones,
  addTen,
  removeTen,
  addOne,
  removeOne,
}: PixiBaseTenBlocksProps) {
  const { width, height } = canvasSize();
  const trayW = (width - PAD * 3) / 4;
  const trayY = PAD + ROD_H + PAD;
  return (
    <Application width={width} height={height} backgroundAlpha={0} antialias>
      <pixiContainer>
        {Array.from({ length: tens }, (_, i) => (
          <PixiRod key={`rod-${i}`} index={i} />
        ))}
        {Array.from({ length: ones }, (_, i) => (
          <PixiCube key={`cube-${i}`} index={i} />
        ))}
        <PixiTray x={PAD} width={trayW} label="+ ten" onTap={addTen} />
        <PixiTray x={PAD + trayW + PAD / 2} width={trayW} label="- ten" onTap={removeTen} />
        <PixiTray x={width / 2 + PAD / 2} width={trayW} label="+ one" onTap={addOne} />
        <PixiTray
          x={width / 2 + PAD / 2 + trayW + PAD / 2}
          width={trayW}
          label="- one"
          onTap={removeOne}
        />
        <pixiText
          text="tens"
          x={PAD}
          y={ONES_GROUP_LABEL_Y}
          style={{ fill: BORDER_COLOR, fontSize: 14 }}
        />
        <pixiText
          text="ones"
          x={onesGroupX()}
          y={ONES_GROUP_LABEL_Y}
          anchor={{ x: 0, y: 0 }}
          style={{ fill: BORDER_COLOR, fontSize: 14 }}
        />
        <pixiContainer y={trayY} />
      </pixiContainer>
    </Application>
  );
}
