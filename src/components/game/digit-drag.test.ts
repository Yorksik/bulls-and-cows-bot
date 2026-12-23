import { describe, expect, it } from "vitest";
import { applyDrop, dragCardCenter, isFarFromCells, pickDropCell, type Box } from "./digit-drag";

// four 50px cells in a row, 4px apart, top at y=300
const boxes: Box[] = [0, 1, 2, 3].map((i) => ({ left: 40 + i * 54, top: 300, width: 50, height: 50 }));

describe("digit drag", () => {
  it("chooses the cell under the visible card, 80px above the finger", () => {
    const finger = { x: 65, y: 405 }; // finger is below the row, the card is on cell 0
    expect(dragCardCenter(finger.x, finger.y)).toEqual({ x: 65, y: 325 });
    expect(pickDropCell(dragCardCenter(finger.x, finger.y), boxes, null)).toBe(0);
    expect(pickDropCell(finger, boxes, null)).toBe(null);
  });

  it("keeps the current cell until another is closer by about 9px", () => {
    expect(pickDropCell({ x: 94, y: 325 }, boxes, 0)).toBe(0); // 2px past the midpoint
    expect(pickDropCell({ x: 94, y: 325 }, boxes, null)).toBe(1);
    expect(pickDropCell({ x: 100, y: 325 }, boxes, 0)).toBe(1);
  });

  it("has no target away from the row", () => {
    expect(pickDropCell({ x: 120, y: 200 }, boxes, 1)).toBe(null);
  });

  it("empties a cell only when its digit is carried more than 60px from the row", () => {
    expect(isFarFromCells({ x: 120, y: 260 }, boxes)).toBe(false);
    expect(isFarFromCells({ x: 120, y: 230 }, boxes)).toBe(true);
    const cells = ["1", "2", null, null];
    expect(applyDrop(cells, "1", 0, null, false)).toEqual(cells);
    expect(applyDrop(cells, "1", 0, null, true)).toEqual([null, "2", null, null]);
  });

  it("swaps cells, and moves a digit from the row without duplicating it", () => {
    expect(applyDrop(["1", "2", null, null], "1", 0, 1, false)).toEqual(["2", "1", null, null]);
    expect(applyDrop(["1", "2", null, null], "1", null, 3, false)).toEqual([null, "2", null, "1"]);
    expect(applyDrop(["1", "2", null, null], "7", null, null, true)).toEqual(["1", "2", null, null]);
  });
});
