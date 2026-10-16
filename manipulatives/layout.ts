/** Geometry shared by the Pixi and DOM ten-frame paths so both stay pixel-identical. */
export const COLS = 5;
export const ROWS = 2;
export const CELL = 56; // px per cell
export const GAP = 8;
export const PAD = 12;

/** Cells in one drawn ten-frame; a build stacks `frames` of them. */
export const CELLS_PER_FRAME = COLS * ROWS;

/** Pixel position of cell `index` within a stack of ten-frames. */
export function cellLayout(index: number) {
  const frameIdx = Math.floor(index / CELLS_PER_FRAME);
  const local = index % CELLS_PER_FRAME;
  const row = Math.floor(local / COLS);
  const col = local % COLS;
  const frameHeight = ROWS * (CELL + GAP) + PAD;
  return {
    x: PAD + col * (CELL + GAP),
    y: PAD + frameIdx * frameHeight + row * (CELL + GAP),
  };
}

/** Canvas/grid size for a `frames`-tall ten-frame stack. */
export function canvasSize(frames: 1 | 2) {
  const frameHeight = ROWS * (CELL + GAP) + PAD;
  return {
    width: PAD * 2 + COLS * CELL + (COLS - 1) * GAP,
    height: PAD + frames * frameHeight,
  };
}
