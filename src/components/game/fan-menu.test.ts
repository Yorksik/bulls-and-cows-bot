import { describe, expect, it } from "vitest";
import { fanLayout, fanTargetAt } from "./fan-menu";
describe("fan menu", () => {
  it("keeps both fans within phone edges and above the finger when space permits", () => {
    for (const width of [320, 393, 430, 1280]) for (const count of [5, 10]) for (const x of [16, width / 2, width - 16]) {
      const layout = fanLayout(count, x, 600, width, 852, 56);
      for (const target of layout.targets) {
        expect(target.x - 22).toBeGreaterThanOrEqual(0);
        expect(target.x + 22).toBeLessThanOrEqual(width);
        expect(target.y + 22).toBeLessThan(600);
        expect(target.y - 22).toBeGreaterThanOrEqual(56);
      }
    }
  });
  it("moves down below the protected header when the digit is near the top", () => {
    expect(fanLayout(10, 20, 70, 320, 852, 56).top).toBe(56);
  });
  it("hits every visible target with the same geometry and never selects disabled digits or gaps", () => {
    const { targets } = fanLayout(10, 160, 500, 320, 852);
    targets.forEach((target, i) => expect(fanTargetAt(targets, [], target.x, target.y)).toBe(i));
    const first = targets[0]!;
    expect(fanTargetAt(targets, [true], first.x, first.y)).toBeNull();
    expect(fanTargetAt(targets, [], 0, 0)).toBeNull();
  });
});
