/**
 * The journey map as one painted place (Tyler, 2026-10-17: the activities should be part of the
 * environment itself, and every element should look like it belongs to one world). The jungle, the
 * sandy path, Banana Grove's banana trees, Lily Pond, Tower Cliffs' bamboo and Seesaw River with its
 * stepping stones are a single illustration in the animals' own glossy cartoon style, painted over a
 * layout sketch of the app's own trail (`scripts/sprites/map_sketch.py`), so each place sits exactly
 * where its station stands. Decorative only; the stations are buttons laid over it.
 *
 * `MapBackdrop` fills the screen around the map with a soft, blurred copy of the same painting, and
 * the map's own edges fade into it, so there is no frame or second jungle around the world. In calm
 * mode it softens and Zen the Sloth hangs from the canopy, as on every other screen.
 */

import type { CSSProperties } from "react";
import { Character } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import type { JourneyLayout } from "./journey";

export function mapUrl(layout: JourneyLayout): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/map_${layout.art}.webp`;
}

/** The map's edges fade out, so the painting melts into its blurred surroundings. */
const FADE_EDGES: CSSProperties = {
  WebkitMaskImage:
    "linear-gradient(to right, transparent, #000 5%, #000 95%, transparent), linear-gradient(to bottom, transparent, #000 5%, #000 95%, transparent)",
  maskImage:
    "linear-gradient(to right, transparent, #000 5%, #000 95%, transparent), linear-gradient(to bottom, transparent, #000 5%, #000 95%, transparent)",
  WebkitMaskComposite: "source-in",
  maskComposite: "intersect",
};

export function JourneyScene({ layout }: { layout: JourneyLayout }) {
  return (
    <img
      src={mapUrl(layout)}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-testid="journey-scene"
      fetchPriority="high"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", userSelect: "none", ...FADE_EDGES }}
    />
  );
}

/** The screen behind the map: the same painting, softly blurred, so the world has no edge. */
export function MapBackdrop({ layout, calm = false, reducedMotion = false }: { layout: JourneyLayout; calm?: boolean; reducedMotion?: boolean }) {
  const still = usePoseOnly(reducedMotion, calm);
  return (
    <div
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-still={still ? "true" : "false"}
      style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none", background: "#3f8f4f" }}
    >
      <img
        src={mapUrl(layout)}
        alt=""
        draggable={false}
        style={{ position: "absolute", left: "-10%", top: "-10%", width: "120%", height: "120%", maxWidth: "none", objectFit: "cover", filter: "blur(22px) saturate(1.1) brightness(0.92)" }}
      />
      {calm && <div style={{ position: "absolute", inset: 0, background: "rgba(255, 255, 255, 0.22)" }} />}
      {calm && (
        // Calm mode: Zen the Sloth hangs quietly from the canopy at the top of the screen.
        <div data-testid="calm-zen" style={{ position: "absolute", top: 0, right: "7%" }}>
          <Character animal="zen" state="idle" size={132} calm />
        </div>
      )}
    </div>
  );
}
