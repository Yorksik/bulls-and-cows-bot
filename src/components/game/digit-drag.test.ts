import { describe, expect, it } from "vitest";
import { applyDrop, dragCardCenter, dragLift, isFarFromCells, pickDropCell, swapsInto, type Box, tossFlight } from "./digit-drag";

// four 50px cells in a row, 4px apart, top at y=300
const boxes: Box[] = [0, 1, 2, 3].map((i) => ({ left: 40 + i * 54, top: 300, width: 50, height: 50 }));

describe("digit drag", () => {
  it("keeps the whole card above a finger on every screen size", () => {
    const card = 64;
    for (const viewport of [320, 360, 393, 430, 768, 1280]) {
      const lift = dragLift({ touch: true, card, viewport });
      const cardBottom = lift - card / 2; // px between the finger and the card's lower edge
      expect(cardBottom).toBeGreaterThanOrEqual(40);
      expect(cardBottom).toBeLessThanOrEqual(56);
    }
    expect(dragLift({ touch: true, card, viewport: 360 })).toBe(72);
    expect(dragLift({ touch: true, card, viewport: 360, contact: 60 })).toBe(78); // a wide thumb pushes it higher
  });

  it("keeps the card under a mouse cursor", () => {
    expect(dragLift({ touch: false, card: 64, viewport: 1280 })).toBe(0);
    expect(dragCardCenter(65, 325, 0)).toEqual({ x: 65, y: 325 });
  });

  it("chooses the cell under the visible card, not under the finger", () => {
    const finger = { x: 65, y: 397 }; // finger is below the row, the card is on cell 0
    expect(dragCardCenter(finger.x, finger.y, 72)).toEqual({ x: 65, y: 325 });
    expect(pickDropCell(dragCardCenter(finger.x, finger.y, 72), boxes, null)).toBe(0);
    expect(pickDropCell(finger, boxes, null)).toBe(null);
  });

  it("swings the card sideways near the top edge instead of sliding it under the finger", () => {
    const right = dragCardCenter(100, 76, 50, 36, 1); // only 40px of room above
    expect(right).toEqual({ x: 130, y: 36 });
    expect(Math.hypot(right.x - 100, right.y - 76)).toBe(50); // still a full lift away from the finger
    expect(dragCardCenter(300, 76, 50, 36, -1)).toEqual({ x: 270, y: 36 });
    expect(dragCardCenter(100, 200, 50, 36, 1)).toEqual({ x: 100, y: 150 });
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

  it("sends the displaced digit to the freed cell only when two digits trade places", () => {
    const cells = ["1", "2", null, null];
    expect(swapsInto(cells, 0, 1)).toBe(0);
    expect(swapsInto(cells, 0, 2)).toBeNull(); // moved to an empty cell
    expect(swapsInto(cells, 0, 0)).toBeNull(); // put back
    expect(swapsInto(cells, null, 1)).toBeNull(); // came from the digit row
  });
});

describe("tossFlight", () => {
  it("throws the digit past the nearer side edge", () => {
    expect(tossFlight(100, 360, 56)).toBe(-156);
    expect(tossFlight(300, 360, 56)).toBe(116);
  });
});
