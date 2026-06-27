/**
 * Backend prop contracts. A {@link Scene} is rendered by (at least) two backends
 * in lockstep: the always-mounted accessible DOM mirror ({@link DomBackend}) and
 * the visual PixiJS canvas (B4). Both read the same scene + a `version` bump to
 * know when to re-draw; neither owns interaction logic — they call back into the
 * scene behaviors the binding hook ({@link import("../useInteraction")}) wires.
 *
 * The DOM mirror is the structural a11y fix for the "opaque canvas" gap: every
 * on-canvas object becomes an addressable, focusable, labelled DOM node, and
 * keyboard ArrowKeys move an entity into the nearest accepting snap. State is
 * NEVER color-only — every node carries a label + shape/icon + text occupancy.
 */

import type { Scene } from "../scene";
import type { PointerSample } from "../pointer";

/** Marker interface for an interaction backend (documentation-only for now). */
export interface InteractionBackend {
  readonly scene: Scene;
  readonly version: number;
}

/**
 * The pointer-handler bag {@link useInteraction} produces and {@link PixiBackend}
 * spreads onto the canvas: each takes a scene-space {@link PointerSample} (the
 * backend has already mapped federated → scene space via `toPointerSample`).
 */
export interface PointerHandlers {
  onPointerDown: (s: PointerSample) => void;
  onPointerMove: (s: PointerSample) => void;
  onPointerUp: (s: PointerSample) => void;
  onPointerCancel: (s: PointerSample) => void;
}

export interface DomBackendProps {
  scene: Scene;
  /** Re-render trigger; bumps with {@link Scene.version}. */
  version: number;
  /** Optional pointer routing for the DOM nodes (B4 may route canvas pointers instead). */
  onEntityPointer?: (entityId: string, ev: React.PointerEvent) => void;
  /** Keyboard-drag commit: place `entityId` into `snapId` (the SR / switch path). */
  onMoveToSnap: (entityId: string, snapId: string) => void;
  reducedMotion: boolean;
  /** Optional explicit live-region announcement; falls back to derived occupancy. */
  liveMessage?: string;
}

/**
 * The visual PixiJS canvas. It binds the same scene + version as the DOM mirror,
 * draws every {@link import("../scene").Entity} generically (by `kind`) over the
 * {@link import("../scene").SnapTarget} drop zones, and routes its federated
 * pointer events back through `pointerHandlers` (already scene-space). The canvas
 * itself is `aria-hidden` — the DOM mirror is the sole a11y surface.
 */
export interface PixiBackendProps {
  scene: Scene;
  /** Re-render trigger; bumps with {@link Scene.version}. */
  version: number;
  /** Scene-space pointer routing (the hook's gesture pipeline). */
  pointerHandlers: PointerHandlers;
  reducedMotion: boolean;
  calmMode?: boolean;
  /** Canvas size in scene-space px. Defaults applied by the backend. */
  width?: number;
  height?: number;
}
