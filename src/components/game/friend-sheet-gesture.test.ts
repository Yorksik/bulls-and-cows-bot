import { describe, expect, it } from "vitest";
import { settleSheet } from "./friend-sheet-gesture";

describe("opponent sheet gestures", () => {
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
});