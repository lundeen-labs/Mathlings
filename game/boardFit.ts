/**
 * The box a board must fit inside (Tyler, 2026-11-01: "I don't want the kids to have to scroll at all").
 *
 * The play screen gives its renderer a box that fills the height left on screen (a flex child with
 * min-height 0), and publishes that box here. `Stage` reads it and scales the scene so that the whole
 * renderer (the scene plus everything around it: tray labels, the Done row) fits the box exactly, instead
 * of guessing the room from the window size. Screens that do not provide a box keep the old window-based
 * estimate.
 */
import { createContext, type RefObject, useContext, useEffect, useState } from "react";

/** The fit box's element, or null when the board is not inside one. */
export const BoardFitContext = createContext<RefObject<HTMLElement | null> | null>(null);

/** The fit box around this board, if any. */
export function useBoardFitBox(): RefObject<HTMLElement | null> | null {
  return useContext(BoardFitContext); // provided by ActivityPlayer (and free play)
}

/**
 * The height (CSS px) the scene may use inside `box`: the box's height minus whatever else the renderer
 * draws (its total height minus the scene's own height). Returns null when it cannot be measured yet.
 *
 * Inputs: the fit box and the scene's outer element (must be inside the box's first child).
 */
export function sceneRoomInBox(box: HTMLElement, scene: HTMLElement): number | null {
  const content = box.firstElementChild as HTMLElement | null; // the renderer's root
  if (!content || box.clientHeight === 0) return null; // not laid out yet
  const others = content.offsetHeight - scene.offsetHeight; // tray labels, the Done row, margins
  return Math.max(0, box.clientHeight - others); // what is left for the scene itself
}

/**
 * The fit box's size in CSS px, kept up to date as it resizes (rotation, Newton's note docking beside the
 * board); null outside a fit box, or before it is laid out. A number pad (`manipulatives/AbstractPad.tsx`,
 * `FactRecall.tsx`) picks the layout that fits it from this, not from the window (fix-verify, 2026-11-05).
 */
export function useFitBoxSize(): { width: number; height: number } | null {
  const box = useBoardFitBox();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const el = box?.current;
    if (!el) return;
    const read = () => {
      const next = el.clientHeight > 0 && el.clientWidth > 0 ? { width: el.clientWidth, height: el.clientHeight } : null;
      setSize((prev) => (prev !== null && next !== null && prev.width === next.width && prev.height === next.height ? prev : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  return size;
}
