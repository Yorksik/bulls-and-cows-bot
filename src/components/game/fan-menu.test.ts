import { describe, expect, it } from "vitest";
import { fanLayout, fanTargetAt } from "./fan-menu";

const DIGITS = [2, 3, 5];
const MARKS = [2, 3];

describe("fan menu", () => {
  it("lays digits out in three rings of 2, 3 and 5 and marks in two rings of 2 and 3", () => {
    const digits = fanLayout({ rings: DIGITS, x: 90, y: 400, width: 393, height: 852 });
    expect(digits.sectors.map((s) => s.ring)).toEqual([0, 0, 1, 1, 1, 2, 2, 2, 2, 2]);
    const marks = fanLayout({ rings: MARKS, x: 90, y: 400, width: 393, height: 852 });
    expect(marks.sectors.map((s) => s.ring)).toEqual([0, 0, 1, 1, 1]);
  });

  it("keeps every sector on screen below the protected header", () => {
    for (const width of [320, 393, 430, 1280]) for (const rings of [DIGITS, MARKS]) for (const prefer of ["side", "down"] as const)
      for (const x of [20, width * 0.3, width / 2, width * 0.7, width - 20]) for (const y of [80, 140, 400, 700]) {
        // digits are only chosen from the current move row, which never sits right under the header
        if (rings === DIGITS && y < 140) continue;
        const layout = fanLayout({ rings, x, y, width, height: 852, safeTop: 56, prefer });
        for (const s of layout.sectors) {
          expect(s.cx).toBeGreaterThanOrEqual(4);
          expect(s.cx).toBeLessThanOrEqual(width - 4);
          expect(s.cy).toBeGreaterThanOrEqual(56);
          expect(s.cy).toBeLessThanOrEqual(852 - 8);
        }
      }
  });

  it("opens a left cell to the right and a right cell to the left over 140 degrees", () => {
    const left = fanLayout({ rings: DIGITS, x: 88, y: 420, width: 393, height: 852, safeTop: 56 });
    expect(left.direction).toBe(0);
    expect(left.span).toBe(140);
    left.sectors.forEach((s) => expect(s.cx).toBeGreaterThan(88));
    const right = fanLayout({ rings: DIGITS, x: 290, y: 420, width: 393, height: 852, safeTop: 56 });
    expect(right.direction).toBe(180);
    right.sectors.forEach((s) => expect(s.cx).toBeLessThan(290));
  });

  it("reads top to bottom on both sides", () => {
    for (const x of [88, 290]) {
      const { sectors } = fanLayout({ rings: DIGITS, x, y: 420, width: 393, height: 852, safeTop: 56 });
      expect(sectors[0]!.cy).toBeLessThan(sectors[1]!.cy);
      expect(sectors[5]!.cy).toBeLessThan(sectors[9]!.cy);
    }
  });

  it("opens marks of the top digit row downwards: right for 1-3, straight for 4-7, left for 8-0", () => {
    const at = (digit: number) => fanLayout({ rings: MARKS, x: 393 * (digit - 0.5) / 10, y: 80, width: 393, height: 852, safeTop: 56, prefer: "down" });
    for (const d of [1, 2, 3]) expect(at(d).direction).toBe(45);
    for (const d of [4, 5, 6, 7]) expect(at(d).direction).toBe(90);
    for (const d of [8, 9, 10]) expect(at(d).direction).toBe(135);
    for (let d = 1; d <= 10; d++) at(d).sectors.forEach((s) => expect(s.cy).toBeGreaterThan(80));
    const middle = at(5).sectors;
    expect(middle[0]!.cx).toBeLessThan(middle[1]!.cx);
    expect(middle[2]!.cx).toBeLessThan(middle[4]!.cx);
  });

  it("starts the first ring 50 px away from the pressed spot", () => {
    for (const rings of [DIGITS, MARKS]) {
      const layout = fanLayout({ rings, x: 88, y: 420, width: 393, height: 852, safeTop: 56 });
      expect(layout.inner).toBe(50);
      expect(Math.min(...layout.sectors.map((s) => s.r0))).toBe(50);
      expect(fanTargetAt(layout, [], 88 + 40, 420)).toBeNull();
    }
  });

  it("hits every sector with the drawn geometry and never selects disabled sectors, the centre or outside", () => {
    const layout = fanLayout({ rings: DIGITS, x: 88, y: 420, width: 393, height: 852 });
    layout.sectors.forEach((s, i) => expect(fanTargetAt(layout, [], s.cx, s.cy)).toBe(i));
    const first = layout.sectors[0]!;
    expect(fanTargetAt(layout, [true], first.cx, first.cy)).toBeNull();
    expect(fanTargetAt(layout, [], 88, 420)).toBeNull();
    expect(fanTargetAt(layout, [], 20, 420)).toBeNull();
    expect(fanTargetAt(layout, [], 88 + layout.outer + 40, 420)).toBeNull();
  });
});
