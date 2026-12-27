/** Sizes of a finished move row, in px. The owner tunes the minimums after testing. */
export const MOVE_CELL = { max: 56, min: 40 };
export const MOVE_GAP = { max: 8, min: 4 };

/** Bull and cow icons and their numbers keep this size however far the digits shrink. */
export const MOVE_ICON = 24;
/** Gap between the bull and cow lines plus the column's bottom pixel. */
const RESULT_EXTRA = 4;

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
 * Cell size, row gap and row height at a scale from 0 (smallest allowed) to 1 (full size).
 * At full size the bulls stand above the cows; once rows shrink the two go side by side, so they stay full size.
 */
export function moveSizes(scale: number, slot: number) {
  const s = Math.min(1, Math.max(0, scale));
  const cell = lerp(MOVE_CELL, s);
  const gap = lerp(MOVE_GAP, s);
  const inline = s < 1;
  const row = Math.max(Math.min(slot, cell), inline ? MOVE_ICON : 2 * MOVE_ICON + RESULT_EXTRA);
  return { cell, gap, row, inline };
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
