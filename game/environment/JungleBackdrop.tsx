/**
 * `<JungleBackdrop>`: the jungle from Tyler's spec ("Core Jungle Environment Prompts") behind every
 * screen, built the way the spec builds it: one illustrated base background per scene, with
 * illustrated overlay sprites cycled frame by frame on top.
 *
 * - The base background steps through the spec's 4 sunbeam phases (normal, brighter, peak,
 *   returning), 2 s each.
 * - Hanging leaves in the two top corners play the spec's 6-frame sway.
 * - Butterflies play the spec's 8-frame wing flap while they drift across the clearing.
 * - Each scene carries its animal's props from the spec: Beaker's vine laboratory setting up
 *   (4 frames, once) and his bubbling beakers (4 frames, looping) in Banana Grove. Newton's carved
 *   bark numbers (5 frames, once) stand on the journey map's trail, in `worldmap/JourneyScene.tsx`.
 *
 * Layers slide with their depth when the camera moves (parallax). Reduced motion or calm mode holds
 * every sequence on one frame; calm mode also leaves the butterflies out and shows Zen the Sloth
 * hanging from the canopy. Purely decorative (`aria-hidden`).
 */

import { type CSSProperties, type ReactNode, useRef } from "react";
import { Character } from "../characters";
import { usePoseOnly } from "../characters/motionGate";
import { PALETTE } from "../palette";
import { useParallaxCamera } from "./parallax";
import { SpriteLoop, useLoopSrc, useSequenceFrame } from "./SpriteLoop";

/** The scenes: the journey map's open jungle, and one per map station. */
export type JungleVariant = "journey" | "grove" | "pond" | "cliffs" | "river";

export const JUNGLE_VARIANTS: readonly JungleVariant[] = ["journey", "grove", "pond", "cliffs", "river"];

/** The backdrop each map region plays in (region ids are the stable catalog ids). */
export const REGION_VARIANT: Record<string, JungleVariant> = {
  number_meadow: "grove",
  fact_forest: "pond",
  place_valley: "cliffs",
  balance_bay: "river",
};

/** The spec's "Ambient Light Filtering (4 sprites needed)": one base background per phase. */
export const SUNBEAM_FRAMES = 4;
export const SUNBEAM_MS = 8000;

export function sceneUrl(variant: JungleVariant, n: number): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/${variant}_${String(n).padStart(2, "0")}.webp`;
}

export interface JungleBackdropProps {
  variant?: JungleVariant;
  /** Calm mode: fewer things on screen, everything still, and Zen the Sloth hangs from the canopy. */
  calm?: boolean;
  reducedMotion?: boolean;
  /** Where the camera looks, each coordinate in [0, 1] across the screen. Without it, the pointer leads. */
  focus?: { x: number; y: number } | null;
  /** `fixed` fills the window behind the page; `fill` fills the nearest positioned parent. */
  mode?: "fixed" | "fill";
}

const FILL: CSSProperties = { position: "absolute", inset: 0 };

/**
 * One depth of the jungle in its own compositor layer, a little larger than the screen so a slid
 * layer never shows a bare edge. Moving the camera only slides these boxes (no repaint).
 */
function Layer({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <div className="jg-layer" style={{ position: "absolute", inset: "-3%" }} data-depth={depth}>
      {children}
    </div>
  );
}

function Scene({ variant, still }: { variant: JungleVariant; still: boolean }) {
  const n = useSequenceFrame(SUNBEAM_FRAMES, SUNBEAM_MS, true, still, 1);
  const src = useLoopSrc(variant, SUNBEAM_FRAMES, n, still);
  if (!src) return null;
  return (
    <img
      src={src}
      fetchPriority="high"
      alt=""
      aria-hidden="true"
      draggable={false}
      data-testid="jungle-scene"
      data-frame={n}
      style={{ ...FILL, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
    />
  );
}

/** A butterfly flapping its 8 frames while it drifts on a slow loop across the clearing. */
function Drifter({ x, y, size, offset, still }: { x: string; y: string; size: number; offset: number; still: boolean }) {
  return (
    <div className={still ? undefined : "jg-drift"} style={{ position: "absolute", left: x, top: y, width: size, animationDelay: `${-offset}ms` }}>
      <SpriteLoop name="butterfly" still={still} offset={offset} style={{ width: size, height: "auto" }} testid="jungle-butterfly" />
    </div>
  );
}

const DRIFT_CSS =
  "@keyframes jg-drift { 0%, 100% { transform: translate(0, 0); } 25% { transform: translate(70px, -30px); } 50% { transform: translate(130px, 10px); } 75% { transform: translate(50px, 34px); } }" +
  " .jg-drift { animation: jg-drift 16s ease-in-out infinite; }" +
  " .jg-layer { transition: transform 900ms cubic-bezier(.22,.9,.3,1); will-change: transform; }" +
  ' [data-still="true"] .jg-layer { transition: none; }';

export function JungleBackdrop({ variant = "journey", calm = false, reducedMotion = false, focus = null, mode = "fixed" }: JungleBackdropProps) {
  const still = usePoseOnly(reducedMotion, calm);
  const ref = useRef<HTMLDivElement | null>(null);
  useParallaxCamera(ref, still, focus);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-variant={variant}
      data-still={still ? "true" : "false"}
      data-calm={calm ? "true" : "false"}
      style={{
        position: mode === "fixed" ? "fixed" : "absolute",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
        background: PALETTE.canopy,
      }}
    >
      <style>{DRIFT_CSS}</style>
      <Layer depth={0.2}>
        <Scene variant={variant} still={still} />
      </Layer>
      {variant === "grove" && (
        <Layer depth={0.6}>
          <SpriteLoop name="vinelab" still={still} style={{ position: "absolute", left: "4%", top: "4%", width: "17%", height: "auto" }} testid="jungle-vinelab" />
          <SpriteLoop name="bubbling" still={still} style={{ position: "absolute", right: "5%", top: "38%", width: "13%", height: "auto" }} testid="jungle-bubbling" />
        </Layer>
      )}
      {!calm && (
        <Layer depth={0.55}>
          <Drifter x="28%" y="30%" size={70} offset={0} still={still} />
          <Drifter x="66%" y="22%" size={56} offset={6000} still={still} />
        </Layer>
      )}
      <Layer depth={0.85}>
        <SpriteLoop name="leaves" still={still} style={{ position: "absolute", left: "-2%", top: "-2%", width: "30%", height: "auto" }} testid="jungle-leaves" />
        <SpriteLoop
          name="leaves"
          still={still}
          offset={2500}
          style={{ position: "absolute", right: "-2%", top: "-2%", width: "26%", height: "auto", transform: "scaleX(-1)" }}
        />
      </Layer>
      {calm && <div style={{ ...FILL, background: "rgba(255, 255, 255, 0.22)" }} />}
      {calm && (
        <div data-testid="calm-zen" style={{ position: "absolute", top: 0, right: "7%" }}>
          <Character animal="zen" state="idle" size={132} calm />
        </div>
      )}
    </div>
  );
}
