import { describe, expect, it } from "vitest";
import { releaseSpeed, tossAt, tossPlan, TOSS_FAST, TOSS_SLOW } from "./toss";

const screen = { width: 400, height: 800, size: 56 };

describe("tossPlan", () => {
  it("throws along the line from the digit's cell through the point of release, in any direction", () => {
    const right = tossPlan({ from: { x: 100, y: 300 }, at: { x: 200, y: 300 }, velocity: 0, ...screen });
    expect([right.dx, right.dy]).toEqual([1, 0]);
    const up = tossPlan({ from: { x: 200, y: 300 }, at: { x: 200, y: 200 }, velocity: 0, ...screen });
    expect([up.dx, up.dy]).toEqual([0, -1]);
    const downLeft = tossPlan({ from: { x: 200, y: 300 }, at: { x: 140, y: 380 }, velocity: 0, ...screen });
    expect(downLeft.dx).toBeCloseTo(-0.6);
    expect(downLeft.dy).toBeCloseTo(0.8);
  });

  it("flies past the edge it was thrown at and never drops to the bottom", () => {
    const plan = tossPlan({ from: { x: 100, y: 300 }, at: { x: 200, y: 300 }, velocity: 0, ...screen });
    const end = tossAt(plan, plan.duration);
    expect(end.x).toBeCloseTo(456); // one card past the right edge
    expect(end.y).toBe(300);
    expect(end.done).toBe(true);
    const up = tossPlan({ from: { x: 200, y: 300 }, at: { x: 200, y: 200 }, velocity: 0, ...screen });
    expect(tossAt(up, up.duration).y).toBeCloseTo(-56);
  });

  it("lasts longer after a gentle release than after a sharp throw", () => {
    const base = { from: { x: 100, y: 300 }, at: { x: 200, y: 300 }, ...screen };
    const slow = tossPlan({ ...base, velocity: 0 });
    const medium = tossPlan({ ...base, velocity: 1 });
    const fast = tossPlan({ ...base, velocity: 5 });
    expect(slow.speed).toBe(TOSS_SLOW);
    expect(fast.speed).toBe(TOSS_FAST);
    expect(slow.duration).toBeCloseTo(800);
    expect(slow.duration).toBeGreaterThan(medium.duration);
    expect(medium.duration).toBeGreaterThan(fast.duration);
    expect(fast.hop).toBeLessThan(slow.hop); // a sharp throw bounces quicker
  });
});

describe("tossAt", () => {
  it("hops: on the paper at each bounce, highest between them, each hop lower", () => {
    const plan = tossPlan({ from: { x: 0, y: 300 }, at: { x: 10, y: 300 }, velocity: 0, ...screen });
    expect(tossAt(plan, 0).lift).toBe(0);
    expect(tossAt(plan, plan.hop / 2).lift).toBeCloseTo(1);
    expect(tossAt(plan, plan.hop).lift).toBeCloseTo(0);
    expect(tossAt(plan, plan.hop * 1.5).lift).toBeCloseTo(0.75);
  });
});

describe("releaseSpeed", () => {
  it("measures the finger over the last moments only", () => {
    const trail = [{ t: 0, x: 0, y: 0 }, { t: 950, x: 100, y: 0 }];
    expect(releaseSpeed(trail, { t: 1000, x: 200, y: 0 })).toBe(2);
    expect(releaseSpeed([{ t: 0, x: 0, y: 0 }], { t: 1000, x: 200, y: 0 })).toBe(0); // held still before letting go
  });
});
