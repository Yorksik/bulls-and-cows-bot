import { describe, expect, it } from "vitest";
import { fitMoves, moveSizes, MOVE_CELL, MOVE_GAP, MOVE_ICON } from "./move-spacing";

// wide screen: a digit has room for the full 56 px cell; the current move row is 72 px tall
const base = { tail: 72, slot: 57, padding: 8 };
const needed = (rows: number, scale: number) => {
  const { row, gap } = moveSizes(scale, base.slot);
  return rows * (row + gap) + base.tail + base.padding;
};

describe("move sizes", () => {
  it("go from 56 px cells with 8 px gaps down to 40 px cells with 4 px gaps, together", () => {
    expect(moveSizes(1, 57)).toMatchObject({ cell: 56, gap: 8, row: 56 });
    expect(moveSizes(0.75, 57)).toMatchObject({ cell: 52, gap: 7 });
    expect(moveSizes(0.5, 57)).toMatchObject({ cell: 48, gap: 6 });
    expect(moveSizes(0.25, 57)).toMatchObject({ cell: 44, gap: 5 });
    expect(moveSizes(0, 57)).toMatchObject({ cell: MOVE_CELL.min, gap: MOVE_GAP.min, row: 40 });
  });
});

describe("bulls and cows", () => {
  it("are 24 px with a 3 px gap between the two lines while the row is tall enough", () => {
    expect(MOVE_ICON).toBe(24);
    expect(moveSizes(1, 57)).toMatchObject({ row: 56, icon: 24, resultGap: 3 });
    expect(moveSizes(0.75, 57)).toMatchObject({ row: 52, icon: 24, resultGap: 3 });
  });

  it("first lose the gap between the lines, keeping 24 px", () => {
    expect(moveSizes(0.625, 57)).toMatchObject({ row: 50, icon: 24, resultGap: 2 });
    expect(moveSizes(0.5, 57)).toMatchObject({ row: 48, icon: 24, resultGap: 0 });
  });

  it("then shrink so that the two lines exactly fill the row", () => {
    expect(moveSizes(0.25, 57)).toMatchObject({ row: 44, icon: 22, resultGap: 0 });
    expect(moveSizes(0, 57)).toMatchObject({ row: 40, icon: 20, resultGap: 0 });
    for (const scale of [0, 0.1, 0.3, 0.6, 0.9, 1]) {
      for (const slot of [20, 39, 57]) {
        const { row, icon, resultGap } = moveSizes(scale, slot);
        expect(2 * icon + resultGap).toBeLessThanOrEqual(row);
        // as large as the row allows
        expect(icon === MOVE_ICON || 2 * icon + resultGap === row).toBe(true);
      }
    }
  });

  it("start at full size on narrow screens and shrink with the rows down to 40 px", () => {
    expect(moveSizes(1, 39)).toMatchObject({ row: 52, icon: 24, resultGap: 3 });
    expect(moveSizes(0, 39)).toMatchObject({ row: 40, icon: 20, resultGap: 0 });
  });
});

describe("fitting moves", () => {
  it("keeps full size while the next move fits, including an exact fit", () => {
    expect(fitMoves({ ...base, rows: 0, available: 10 })).toBe(1);
    expect(fitMoves({ ...base, rows: 5, available: needed(5, 1) })).toBe(1);
    expect(fitMoves({ ...base, rows: 5, available: 900 })).toBe(1);
  });

  it("shrinks cells and gaps only as far as needed for the next move to fit", () => {
    const available = needed(8, 1);
    const scale = fitMoves({ ...base, rows: 9, available });
    expect(scale).toBeGreaterThan(0);
    expect(scale).toBeLessThan(1);
    // tight: fits, and anything noticeably larger would not
    expect(needed(9, scale)).toBeLessThanOrEqual(available);
    expect(needed(9, scale + 0.01)).toBeGreaterThan(available);
    const { cell, gap } = moveSizes(scale, base.slot);
    expect(cell).toBeGreaterThan(MOVE_CELL.min);
    expect(gap).toBeGreaterThan(MOVE_GAP.min);
    expect(gap).toBeLessThan(MOVE_GAP.max);
  });

  it("fits two more moves between full size and the minimum on a six-row screen", () => {
    const available = needed(6, 1);
    expect(fitMoves({ ...base, rows: 8, available })).toBeGreaterThan(0);
    expect(fitMoves({ ...base, rows: 9, available })).toBe(0);
  });

  it("stops at the minimum and leaves the rest to scrolling", () => {
    expect(fitMoves({ ...base, rows: 30, available: 400 })).toBe(0);
  });

  it("counts the real row height on narrow screens where cells are already small", () => {
    const narrow = { ...base, slot: 39 };
    const { row } = moveSizes(1, 39);
    expect(row).toBe(52); // at full size the bull and cow column is taller than a 39 px cell
    expect(fitMoves({ ...narrow, rows: 4, available: 4 * (row + 8) + 72 + 8 })).toBe(1);
    expect(fitMoves({ ...narrow, rows: 5, available: 4 * (row + 8) + 72 + 8 })).toBeLessThan(1);
  });
});
