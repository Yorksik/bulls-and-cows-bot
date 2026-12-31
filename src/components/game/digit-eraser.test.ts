import { describe, expect, it } from "vitest";
import { commitsErase, eraseBlur, eraseProgress, ERASER_LEAD, eraserX, markReveal, startsEraser, stripGesture } from "./digit-eraser";

describe("reversible strip eraser", () => {
  it("requires a sharp rightward swipe, not slow drift or a leftward swipe", () => {
    expect(startsEraser(32, 3, 40)).toBe(true);
    expect(startsEraser(32, 3, 150)).toBe(false);
    expect(startsEraser(-32, 3, 40)).toBe(false);
    expect(startsEraser(32, 30, 40)).toBe(false);
  });
  it("separates downward dragging from horizontal wiping and tap jitter", () => {
    expect(stripGesture(2, 20)).toBe("drag");
    expect(stripGesture(20, 2)).toBe("horizontal");
    expect(stripGesture(4, 3)).toBe("pending");
  });
  it("clears from digit 1 regardless of where the swipe starts", () => {
    // Finger at 9 after starting at 5: all digits 1..8 are erased.
    for (let i = 0; i < 8; i++) expect(markReveal(285, 10 + i * 32, 32)).toBe(0);
    expect(markReveal(285, 266, 32)).toBeCloseTo(13 / 32);
    expect(markReveal(285, 298, 32)).toBe(1);
  });
  it("progressively restores original marks back past the starting point", () => {
    expect(markReveal(200, 138, 32)).toBe(0);
    expect(markReveal(154, 138, 32)).toBe(0.5);
    expect(markReveal(138, 138, 32)).toBe(1);
    expect(markReveal(10, 10, 32)).toBe(1);
  });
  it("runs left of the finger but still reaches both ends of the row", () => {
    expect(eraserX(150, 10, 320)).toBe(150 - ERASER_LEAD);
    expect(eraserX(12, 10, 320)).toBe(10);
    expect(eraserX(330, 10, 320)).toBe(330);
    for (let x = 11; x <= 330; x++) expect(eraserX(x, 10, 320)).toBeGreaterThanOrEqual(eraserX(x - 1, 10, 320));
  });
  it("blurs passed digits and sharpens them again on the way back", () => {
    expect(eraseBlur(markReveal(200, 138, 32))).toBeGreaterThan(0);
    expect(eraseBlur(markReveal(138, 138, 32))).toBe(0);
  });
  it("commits only a full wipe, never partial clearing, and cancels safely", () => {
    expect(commitsErase(0.69)).toBe(false);
    expect(commitsErase(0.7)).toBe(true);
    expect(commitsErase(1)).toBe(true);
    expect(commitsErase(1, true)).toBe(false);
    expect(eraseProgress(-20, 10, 320)).toBe(0);
    expect(eraseProgress(500, 10, 320)).toBe(1);
  });
});
