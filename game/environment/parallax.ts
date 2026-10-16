/**
 * Parallax for the layered jungle: each layer slides by its depth times a camera offset, so near
 * leaves move more than the far trees (the ages 6-9 "subtle parallax backgrounds"). The camera
 * follows the pointer, or a focus point a screen chooses (the journey map looks toward the station
 * the child is on). Reduced motion or calm mode holds the camera still at the centre.
 */

import { type RefObject, useEffect } from "react";

/** How far, in CSS pixels, the nearest layer slides at the edge of the screen. */
export const PARALLAX_REACH = { x: 28, y: 12 } as const;

/** A layer's offset for a camera at (cx, cy), each in [-1, 1]. Depth 0 is the sky, 1 the foreground. */
export function layerOffset(depth: number, cx: number, cy: number): { x: number; y: number } {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    x: Math.round(-clamp(cx) * depth * PARALLAX_REACH.x * 10) / 10,
    y: Math.round(-clamp(cy) * depth * PARALLAX_REACH.y * 10) / 10,
  };
}

/** A layer's transform for a camera at (cx, cy). */
export function layerTransform(depth: number, cx: number, cy: number): string {
  const o = layerOffset(depth, cx, cy);
  return `translate(${o.x}px, ${o.y}px)`;
}

/**
 * Point the camera: write each layer's own transform. The transform goes straight onto the layer
 * boxes (not a custom property on the backdrop, which every element of the jungle would inherit),
 * so a camera move restyles a handful of composited boxes and repaints nothing.
 */
function setCamera(el: HTMLElement, cx: number, cy: number) {
  for (const layer of el.querySelectorAll<HTMLElement>("[data-depth]")) {
    layer.style.transform = layerTransform(Number(layer.dataset.depth), cx, cy);
  }
}

/**
 * Drive the camera of the layers inside `ref`. With a `focus` (each coordinate in [0, 1] across
 * the screen) the camera looks there; otherwise it follows the pointer. Still screens keep it at
 * the centre.
 */
export function useParallaxCamera(
  ref: RefObject<HTMLElement | null>,
  still: boolean,
  focus?: { x: number; y: number } | null,
): void {
  const fx = focus?.x;
  const fy = focus?.y;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (still) {
      setCamera(el, 0, 0);
      return;
    }
    if (fx !== undefined && fy !== undefined) {
      setCamera(el, (fx - 0.5) * 2, (fy - 0.5) * 2);
      return;
    }
    if (typeof window === "undefined") return;
    let frame: number | null = null;
    let last = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      last = {
        x: (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
        y: (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2,
      };
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        setCamera(el, last.x, last.y);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [ref, still, fx, fy]);
}
