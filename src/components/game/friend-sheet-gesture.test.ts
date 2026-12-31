import { describe, expect, it } from "vitest";
import { emphasizeLatestMove, gestureAxis, sheetCurl, sheetReveal, settleSheet } from "./friend-sheet-gesture";

describe("opponent sheet gestures", () => {
  it("enlarges only the latest move when the collapsed list overflows", () => {
    expect(emphasizeLatestMove(true, 32, 7, 8)).toBe(true);
    expect(emphasizeLatestMove(true, 32, 6, 8)).toBe(false);
    expect(emphasizeLatestMove(false, 32, 7, 8)).toBe(false);
    expect(emphasizeLatestMove(true, 80, 7, 8)).toBe(false);
  });
  it("reveals results continuously before the digits", () => {
    expect(sheetReveal(32)).toEqual({ results: 0, digits: 0 });
    expect(sheetReveal(56)).toEqual({ results: 0.5, digits: 0 });
    expect(sheetReveal(80)).toEqual({ results: 1, digits: 0 });
    expect(sheetReveal(136)).toEqual({ results: 1, digits: 0.5 });
    expect(sheetReveal(192)).toEqual({ results: 1, digits: 1 });
  });
  it("separates vertical scrolling from horizontal pulling", () => {
    expect(gestureAxis(3, 4)).toBeNull();
    expect(gestureAxis(12, 5)).toBe("x");
    expect(gestureAxis(-12, 5)).toBe("x");
    expect(gestureAxis(4, -15)).toBe("y");
  });
  it("swipes left through the three positions", () => {
    expect(settleSheet(0, 30, 100)).toBe(1);
    expect(settleSheet(1, 30, 100)).toBe(2);
    expect(settleSheet(2, 30, 100)).toBe(2);
  });
  it("swipes right through the three positions", () => {
    expect(settleSheet(2, -30, 100)).toBe(1);
    expect(settleSheet(1, -30, 100)).toBe(0);
    expect(settleSheet(0, -30, 100)).toBe(0);
  });
  it("settles slow dragging at the closest content width", () => {
    expect(settleSheet(0, 55, 1000)).toBe(1);
    expect(settleSheet(2, -120, 1000)).toBe(1);
  });
  it("cycles positions on a tap", () => {
    expect(settleSheet(0, 0, 100)).toBe(1);
    expect(settleSheet(1, 0, 100)).toBe(2);
    expect(settleSheet(2, 0, 100)).toBe(0);
  });
  it("folds the corner further as the sheet is pulled, up to a small fold", () => {
    expect(sheetCurl(0)).toBe(0);
    expect(sheetCurl(20)).toBe(0.5);
    expect(sheetCurl(-20)).toBe(0.5);
    expect(sheetCurl(300)).toBe(1);
  });
});