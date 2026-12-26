import { describe, expect, it } from "vitest";
import { moveSpacing } from "./move-spacing";

describe("move spacing", () => {
  it("keeps 8 px when the current move fits, including an exact fit", () => {
    expect(moveSpacing(144, [56, 72], 8, false)).toBe(8);
    expect(moveSpacing(200, [56, 72], 8, false)).toBe(8);
  });
  it("switches to 5 px only when the new move does not fit", () => {
    expect(moveSpacing(200, [56, 56, 72], 8, false)).toBe(5);
    expect(moveSpacing(143, [56, 72], 8, false)).toBe(5);
  });
  it("stays compact for the party without bouncing back during animation", () => {
    expect(moveSpacing(300, [56, 72], 8, true)).toBe(5);
  });
});