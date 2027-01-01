import { describe, expect, it } from "vitest";
import { releaseSpeed, tossPlan, tossStart, tossStep, tossView, TOSS_FAST, TOSS_SLOW, type TossPlan, type TossState } from "./toss";

const screen = { width: 400, height: 800, size: 56 };
const throwRight = (velocity = 0) => tossPlan({ from: { x: 100, y: 300 }, at: { x: 160, y: 300 }, velocity, ...screen });

/** Runs the flight in frames of `frame` ms and reports every frame. */
function fly(plan: TossPlan, frame = 1000 / 60) {
  const frames: TossState[] = [];
  let s = tossStart(plan);
  for (let i = 0; i < 2000 && !s.done; i++) {
    s = tossStep(plan, s, frame);
    frames.push(s);
  }
  return frames;
}

/** Highest point reached between hit number `hit` and the next one. */
const peak = (frames: TossState[], hit: number) => Math.max(...frames.filter((f) => f.hits === hit).map((f) => f.z));

describe("tossPlan", () => {
  it("throws along the line from the digit's cell through the point of release, in any direction", () => {
    expect([throwRight().dx, throwRight().dy]).toEqual([1, 0]);
    const up = tossPlan({ from: { x: 200, y: 300 }, at: { x: 200, y: 200 }, velocity: 0, ...screen });
    expect([up.dx, up.dy]).toEqual([0, -1]);
    const downLeft = tossPlan({ from: { x: 200, y: 300 }, at: { x: 140, y: 380 }, velocity: 0, ...screen });
    expect(downLeft.dx).toBeCloseTo(-0.6);
    expect(downLeft.dy).toBeCloseTo(0.8);
  });

  it("throws further after a sharp flick than after a gentle release", () => {
    expect(throwRight(0).speed).toBe(TOSS_SLOW);
    expect(throwRight(1).speed).toBeGreaterThan(TOSS_SLOW);
    const wide = tossPlan({ from: { x: 100, y: 300 }, at: { x: 160, y: 300 }, velocity: 5, ...screen, width: 2000 });
    expect(wide.speed).toBe(TOSS_FAST);
  });

  it("comes to rest on the screen even when thrown hard at a near edge", () => {
    const plan = throwRight(5);
    const end = fly(plan).at(-1)!;
    const view = tossView(plan, end);
    expect(view.x).toBeLessThanOrEqual(400 - 28 + 0.5);
    expect(view.x).toBeGreaterThan(300);
    expect(view.y).toBe(300);
  });
});

describe("flight", () => {
  it("makes three jumps: the first full height, then about 35% and 10%, each shorter in the air", () => {
    const plan = throwRight();
    const frames = fly(plan, 4);
    expect(peak(frames, 0)).toBeCloseTo(plan.height, 0);
    expect(peak(frames, 1) / plan.height).toBeCloseTo(0.35, 2);
    expect(peak(frames, 2) / plan.height).toBeCloseTo(0.1, 2);
    const hit = (n: number) => frames.find((f) => f.hits === n)!.hitMs;
    const air = [hit(1), hit(2) - hit(1), hit(3) - hit(2)];
    expect(air[1]).toBeLessThan(air[0]!);
    expect(air[2]).toBeLessThan(air[1]!);
    expect(frames.at(-1)!.hits).toBe(3); // and no fourth one
  });

  it("moves the shadow along a straight line, ever slower, and stops it dead at the last landing", () => {
    const plan = tossPlan({ from: { x: 200, y: 300 }, at: { x: 170, y: 340 }, velocity: 0, ...screen });
    const frames = fly(plan);
    const flying = frames.filter((f) => f.rest < 0);
    flying.forEach((f, i) => {
      const v = tossView(plan, f);
      expect((v.x - plan.x) * plan.dy - (v.y - plan.y) * plan.dx).toBeCloseTo(0); // on the line
      if (i > 0) expect(f.speed).toBeLessThan(flying[i - 1]!.speed);
    });
    const landed = frames.find((f) => f.rest >= 0)!;
    expect(landed.speed).toBe(0);
    expect(frames.at(-1)!.travel).toBe(landed.travel);
  });

  it("draws the ball above its shadow by the height, bigger the higher, over a smaller and paler shadow", () => {
    const plan = throwRight();
    const frames = fly(plan, 4);
    const ground = tossView(plan, tossStart(plan));
    expect([ground.z, ground.scale, ground.shadowScale, ground.shadowOpacity]).toEqual([0, 1, 1, 0.5]);
    const top = tossView(plan, frames.filter((f) => f.hits === 0).reduce((a, b) => (b.z > a.z ? b : a)));
    expect(top.z).toBeCloseTo(plan.height, 0);
    expect(top.scale).toBeCloseTo(1.45, 2);
    expect(top.shadowScale).toBeCloseTo(0.65, 2);
    expect(top.shadowOpacity).toBeCloseTo(0.2, 2);
    expect(top.y).toBe(300); // the shadow itself never leaves the table line
  });

  it("tumbles: every hit reverses and slows the spin, switches the drawing and squashes the ball for a moment", () => {
    const plan = throwRight();
    const frames = fly(plan, 4);
    const at = (n: number) => frames.find((f) => f.hits === n)!;
    expect(plan.spin).toBeGreaterThan(0);
    expect(at(1).spin).toBeLessThan(0);
    expect(Math.abs(at(1).spin)).toBeLessThan(plan.spin);
    expect(at(2).spin).toBeGreaterThan(0);
    expect(at(3).spin).toBe(0);
    expect([0, 1, 2].map((n) => tossView(plan, at(n)).shape)).toEqual([0, 1, 2]);
    const hit = tossView(plan, at(1));
    expect([hit.scaleX, hit.scaleY]).toEqual([1.15, 0.85]);
    const later = tossView(plan, frames.find((f) => f.hits === 1 && f.ms - f.hitMs > 60)!);
    expect([later.scaleX, later.scaleY]).toEqual([1, 1]);
  });

  it("rocks in place after the last landing, then fades away and ends", () => {
    const plan = throwRight();
    const frames = fly(plan, 4);
    const resting = frames.filter((f) => f.rest >= 0);
    const turns = resting.map((f) => tossView(plan, f).turn - f.turn);
    expect(Math.max(...turns)).toBeGreaterThan(3);
    expect(Math.min(...turns)).toBeLessThan(-1);
    expect(tossView(plan, resting[0]!).opacity).toBe(1);
    expect(tossView(plan, frames.at(-1)!).opacity).toBe(0);
    expect(frames.at(-1)!.done).toBe(true);
  });

  it("flies the same at any frame rate", () => {
    const plan = throwRight(1);
    const smooth = fly(plan, 1000 / 120).at(-1)!;
    const choppy = fly(plan, 1000 / 24).at(-1)!;
    expect(choppy.travel).toBeCloseTo(smooth.travel, 5);
    expect(choppy.hits).toBe(smooth.hits);
  });
});

describe("releaseSpeed", () => {
  it("measures the finger over the last moments only", () => {
    const trail = [{ t: 0, x: 0, y: 0 }, { t: 950, x: 100, y: 0 }];
    expect(releaseSpeed(trail, { t: 1000, x: 200, y: 0 })).toBe(2);
    expect(releaseSpeed([{ t: 0, x: 0, y: 0 }], { t: 1000, x: 200, y: 0 })).toBe(0); // held still before letting go
  });
});
