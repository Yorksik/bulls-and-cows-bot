/** Sizes of a finished move row, in px. The owner tunes the minimums after testing. */
export const MOVE_CELL = { max: 56, min: 40 };
export const MOVE_GAP = { max: 8, min: 4 };

/** Full size of the bull and cow icons and their numbers. */
export const MOVE_ICON = 24;
/** Gap between the bull line and the cow line at full size; it closes before the icons shrink. */
export const RESULT_GAP = 3;
/** Height of the two-line result at full size. */
const RESULT_FULL = 2 * MOVE_ICON + RESULT_GAP + 1;

export type MoveFit = {
  /** Height of the move list. */
  available: number;
  /** Finished moves shown above the current one. */
  rows: number;
  /** Height of what follows the finished moves: the current move row, or the end-of-game note. */
  tail: number;
  /** Width one digit can take in a finished row; narrow screens cap the cell below its full size. */
  slot: number;
  /** Vertical padding of the list. */
  padding: number;
};

const lerp = (range: { max: number; min: number }, scale: number) => range.min + (range.max - range.min) * scale;

/**
 * Cell size, row gap, row height and result sizes at a scale from 0 (smallest allowed) to 1 (full size).
 * The bulls always stand above the cows. The result follows the row height: first the gap between
 * its two lines closes, then the icons shrink so that both lines exactly fill the row.
 */
export function moveSizes(scale: number, slot: number) {
  const s = Math.min(1, Math.max(0, scale));
  const cell = lerp(MOVE_CELL, s);
  const gap = lerp(MOVE_GAP, s);
  // on narrow screens the digits are already small, so there the result sets the row height while it shrinks
  const row = Math.max(Math.min(slot, cell), lerp({ max: RESULT_FULL, min: MOVE_CELL.min }, s));
  const resultGap = Math.min(RESULT_GAP, Math.max(0, row - 2 * MOVE_ICON));
  const icon = Math.min(MOVE_ICON, (row - resultGap) / 2);
  return { cell, gap, row, icon, resultGap };
}

function neededHeight(fit: MoveFit, scale: number) {
  const { gap, row } = moveSizes(scale, fit.slot);
  const gaps = fit.tail > 0 ? fit.rows : Math.max(0, fit.rows - 1);
  return fit.rows * row + gaps * gap + fit.tail + fit.padding;
}

/**
 * The largest scale at which every finished move and the next one fit without scrolling.
 * Cells and gaps shrink together; at 0 the list scrolls instead of shrinking further.
 */
export function fitMoves(fit: MoveFit): number {
  if (fit.rows === 0 || neededHeight(fit, 1) <= fit.available) return 1;
  if (neededHeight(fit, 0) >= fit.available) return 0;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (neededHeight(fit, mid) <= fit.available) low = mid;
    else high = mid;
  }
  return low;
}
