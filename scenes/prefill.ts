/**
 * Pieces that are already on a board when the child first sees it. Two kinds, built differently
 * because the runtime treats them differently:
 *
 * - **Locked** ({@link lockedPrefill}): the number already given (make-ten's addend). Each piece is
 *   built into its cell before `createScene`, is not draggable, is not a keyboard stop, and carries
 *   `data.locked = 1`. A tap ignores it (`interaction/scene.ts` `tapEntity`), it is never picked up
 *   (`entityAt` hit-tests draggable pieces only), and a scene's `deriveAnswer` leaves it out of the
 *   count.
 * - **Removable** ({@link placePrefill}): pieces the child may take away again. Build them in the
 *   tray, call `createScene` (which records each draggable piece's tray origin), THEN move them onto
 *   their snaps. A tap on one sends it back to its origin. The moves bump the scene version before any
 *   renderer subscribes, and `useInteraction` measures "touched" from the version it first sees, so a
 *   board that starts with removable pieces still reads as untouched.
 */

import {
  type Entity,
  type EntityKind,
  type Scene,
  type Shape,
  type SnapTarget,
  moveEntityToSnap,
} from "../interaction/scene";

/** What a locked piece needs from its builder; its place, lock and focus order are set here. */
export interface PrefillPiece {
  id: string;
  kind: EntityKind;
  shape: Shape;
  a11yLabel: string;
}

/**
 * Build `n` locked pieces into `cells[0..n)`: piece `i` sits centred in `cells[i]` and is pushed onto
 * that cell's occupant list (a capacity-1 cell is then full). Call it on the snaps before
 * `createScene`; the snaps are mutated in place.
 */
export function lockedPrefill(cells: readonly SnapTarget[], n: number, make: (i: number) => PrefillPiece): Entity[] {
  const prefills: Entity[] = [];
  for (let i = 0; i < n; i++) {
    const cell = cells[i];
    const piece = make(i);
    prefills.push({
      id: piece.id,
      kind: piece.kind,
      pos: { x: cell.pos.x, y: cell.pos.y },
      shape: piece.shape,
      draggable: false,
      occupies: cell.id,
      a11yLabel: piece.a11yLabel,
      tabIndexOrder: -1, // pre-fills come before the tray and are not focusable as drags
      data: { locked: 1 },
    });
    cell.occupants.push(piece.id); // the cell is now full (capacity 1)
  }
  return prefills;
}

/** One removable piece and the snap it starts on. */
export interface PrefillMove {
  entityId: string;
  snapId: string;
}

/**
 * Move removable pieces onto their snaps on a scene that `createScene` has already made, so each keeps
 * the tray origin a tap sends it back to. A move the snap refuses (wrong kind, full) is skipped, as
 * `moveEntityToSnap` skips it.
 */
export function placePrefill(scene: Scene, moves: readonly PrefillMove[]): void {
  for (const m of moves) moveEntityToSnap(scene, m.entityId, m.snapId);
}
