import { describe, expect, it } from "vitest";
import { fanLayout, fanPreferred, fanTargetAt } from "./fan-menu";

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

  it("starts a left fan at 11 o'clock sweeping clockwise and a right fan at 1 o'clock sweeping counter-clockwise", () => {
    // 11 o'clock is -120 degrees and 1 o'clock is -60 degrees (0 = right, clockwise on screen)
    for (const [rings, span] of [[DIGITS, 140], [MARKS, 120]] as const) {
      const left = fanPreferred("side", 150, 393, rings === DIGITS);
      expect(left.span).toBe(span);
      expect(left.direction - span / 2).toBe(-120);
      const right = fanPreferred("side", 250, 393, rings === DIGITS);
      expect(right.direction + span / 2).toBe(-60);
    }
    // with room on every side the fan keeps exactly that start
    const left = fanLayout({ rings: DIGITS, x: 600, y: 500, width: 1280, height: 852, safeTop: 56 });
    expect(left.direction - left.span / 2).toBe(-120);
    const right = fanLayout({ rings: DIGITS, x: 680, y: 500, width: 1280, height: 852, safeTop: 56 });
    expect(right.direction + right.span / 2).toBe(-60);
  });

  it("opens upwards and reads left to right on both sides", () => {
    for (const x of [150, 250]) {
      const { sectors, y } = fanLayout({ rings: DIGITS, x, y: 500, width: 393, height: 852, safeTop: 56 });
      expect(Math.min(...sectors.map((s) => s.cy))).toBeLessThan(y - 150);
      expect(sectors[0]!.cx).toBeLessThan(sectors[1]!.cx);
      expect(sectors[5]!.cx).toBeLessThan(sectors[9]!.cx);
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
      const mid = layout.direction * Math.PI / 180;
      expect(fanTargetAt(layout, [], 88 + Math.cos(mid) * 40, 420 + Math.sin(mid) * 40)).toBeNull();
    }
  });

  it("hits every sector with the drawn geometry and never selects disabled sectors, the centre or outside", () => {
    const layout = fanLayout({ rings: DIGITS, x: 88, y: 420, width: 393, height: 852 });
    layout.sectors.forEach((s, i) => expect(fanTargetAt(layout, [], s.cx, s.cy)).toBe(i));
    const first = layout.sectors[0]!;
    expect(fanTargetAt(layout, [true], first.cx, first.cy)).toBeNull();
    expect(fanTargetAt(layout, [], 88, 420)).toBeNull();
    expect(fanTargetAt(layout, [], 88, 420 + 100)).toBeNull();
    const far = layout.direction * Math.PI / 180, beyond = layout.outer + 40;
    expect(fanTargetAt(layout, [], 88 + Math.cos(far) * beyond, 420 + Math.sin(far) * beyond)).toBeNull();
  });
});
