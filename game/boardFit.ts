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
 * What a child presses on a board, and where a piece can land: every button (pieces are buttons), choice,
 * number tile and drop slot. A number tile's radio input is measured by its label, which is what is drawn.
 */
const BOARD_TARGETS = 'button, [role="button"], [role="radio"], input, [data-testid^="snap-"]';

/** The least room between two pieces' centres a child's finger needs (CSS px; WCAG 2.2 target spacing). */
const PIECE_PITCH_PX = 24;

/**
 * How large the board in `box` is drawn: the width (CSS px) of its first drop slot, which a board's scene
 * scales with it (a slot is not moved by physics, unlike a piece settling in a tray). Null when the board has
 * no slot laid out (a board of buttons and number tiles, which does not scale).
 */
export function slotWidth(box: HTMLElement): number | null {
  const slot = box.querySelector<HTMLElement>('[data-testid^="snap-"]');
  const width = slot?.getBoundingClientRect().width ?? 0;
  return width > 0 ? width : null;
}

/**
 * Whether drawing the board `shrink` times as large (under 1: smaller) left a piece closer than
 * {@link PIECE_PITCH_PX} to its nearest neighbour that was not before (its nearest distance now under it, that
 * distance divided by `shrink` at least it): the phone gate's pitch rule, by piece (`e2e/kinds-probe.mjs`), over
 * every piece, free or placed. The gate measures free pieces only (a tray packs them, and any free nut is as good
 * as the next); the column holds placed ones to it too, so a frame of placed coconuts it packs under a finger's
 * width keeps its room (review of F7: Coconut Spill's placed coconuts at 640 x 320, a new axe `target-size`
 * failure). Pieces with no size (not laid out) are skipped.
 */
function packedTighter(box: HTMLElement, shrink: number): boolean {
  const pieces = [...box.querySelectorAll<HTMLElement>('[data-testid="entity-node"]')]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }));
  return pieces.some((p, i) => {
    const nearest = Math.min(...pieces.filter((_, j) => j !== i).map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
    return nearest < PIECE_PITCH_PX && nearest / shrink >= PIECE_PITCH_PX;
  });
}

/** What of a board cannot be reached where it is drawn ({@link boardReach}). */
export interface BoardReach {
  /** The pieces, keys, choices and drop slots whose centre does not take a press for them (`reached`). */
  covered: Set<string>;
  /** How far (CSS px) the frame around the board overflows, the larger of across and down. */
  overflow: number;
}

/** A piece the board's mirror reads as free ("..., free": `game/Stage.tsx`). */
function isFreePiece(el: Element): boolean {
  return el.getAttribute("data-testid") === "entity-node" && (el.textContent ?? "").includes(", free");
}

/** A piece's sort: its name without its count ("nut 3" and "nut 4" are both "nut"). */
function sortOf(el: Element): string {
  return (el.getAttribute("aria-label") ?? "").replace(/\s+\d+$/, "");
}

/**
 * Whether a press at the centre of `target`, landing on `hit`, gets the child what they reached for, by the
 * phone gate's rule (`e2e/kinds-probe.mjs`): a piece, key or choice must take it itself, though a free piece is
 * as good as another free piece of its sort (trays pack them closer than their hit boxes); a drop slot is
 * reached by anything of the board's own (a piece resting on it, the board's ground).
 */
function reached(box: HTMLElement, target: HTMLElement, hit: Element | null): boolean {
  if (hit === null || !box.contains(hit)) return false; // off screen, or under something that is not the board
  if (target.getAttribute("data-testid")?.startsWith("snap-")) return true;
  if (target.contains(hit)) return true;
  const piece = hit.closest('[data-testid="entity-node"]');
  return piece !== null && isFreePiece(target) && isFreePiece(piece) && sortOf(piece) === sortOf(target);
}

/**
 * What of the board in `box` cannot be reached where it is drawn (`reached`): every piece, key, choice and drop
 * slot whose centre does not take a press for it, named by its entity id, test id or label; and how far `frame`
 * (the one-screen frame around the board; the box itself by default) overflows. Targets with no size (not laid
 * out) are skipped, so a page without layout reaches all. Reads layout only; changes nothing.
 */
export function boardReach(box: HTMLElement, frame: HTMLElement = box): BoardReach {
  const covered = new Set<string>();
  const overflow = Math.max(0, frame.scrollWidth - frame.clientWidth, frame.scrollHeight - frame.clientHeight);
  if (typeof document.elementFromPoint !== "function") return { covered, overflow }; // no hit testing here
  box.querySelectorAll<HTMLElement>(BOARD_TARGETS).forEach((found, i) => {
    const el = found instanceof HTMLInputElement ? (found.closest("label") ?? found) : found; // a tile's label is what is drawn
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return; // not drawn
    if (reached(box, el, document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) return;
    covered.add(found.getAttribute("data-entity-id") ?? found.getAttribute("data-testid") ?? found.getAttribute("aria-label") ?? `#${i}`);
  });
  return { covered, overflow };
}

/**
 * Whether the board in `box` is no harder to play than it was (`before`, its {@link boardReach} before it gave up
 * room; omitted, a board that reached everything and fitted): nothing is out of reach that was not (`covered`),
 * `frame` overflows no more than it did (and never by more than 2 px when it fitted), and, when the board is now
 * drawn `shrink` times as large (1 by default: unchanged), no piece, free or placed, came closer than a finger's
 * width to its nearest neighbour that was not. The play screen asks it after giving up a column beside the board on a
 * sideways phone (`player/ActivityPlayer.tsx`, contract wave-1b.md E19 (b)): a board that fails gets its room
 * back. Reads layout only; changes nothing.
 */
export function boardKeepsClear(box: HTMLElement, frame: HTMLElement = box, shrink = 1, before: BoardReach = { covered: new Set(), overflow: 0 }): boolean {
  const now = boardReach(box, frame);
  if (now.overflow > Math.max(2, before.overflow)) return false; // cut off, or cut off more
  if (shrink < 1 && packedTighter(box, shrink)) return false; // pieces now too close for a finger
  return [...now.covered].every((target) => before.covered.has(target)); // nothing newly out of reach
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
