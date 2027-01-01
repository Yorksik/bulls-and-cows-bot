// Pure physics of a digit thrown out of its cell, seen from above like a ball served onto a table:
// it leaves along the line from its cell through the point of release and hops until it is off the screen.
import type { Point } from "./digit-drag";

export const TOSS_CRUMPLE_MS = 200; // the card turns into a paper ball while it already travels
export const TOSS_SLOW = 320; // px/s when the digit was only carried out and let go
export const TOSS_FAST = 1300; // px/s after a sharp flick
const FLICK = 2; // px/ms of finger speed that counts as the sharpest throw
const HOP_SLOW_MS = 430;
const HOP_FAST_MS = 170;
const HOP_DECAY = 0.75; // each hop is lower than the one before
const HOP_FLOOR = 0.25; // but the ball keeps hopping until it is gone
const TRAIL_MS = 100; // how far back the finger's path counts as the throw

export type Sample = { t: number; x: number; y: number };
export type TossPlan = { x: number; y: number; dx: number; dy: number; speed: number; duration: number; hop: number; ball: number };
export type TossState = { x: number; y: number; lift: number; turn: number; done: boolean };

/** Finger speed in px/ms over the last moments before the release; 0 when it stood still. */
export function releaseSpeed(trail: readonly Sample[], end: Sample): number {
  const first = trail.find((s) => end.t - s.t <= TRAIL_MS && end.t > s.t);
  if (!first) return 0;
  return Math.hypot(end.x - first.x, end.y - first.y) / (end.t - first.t);
}

/**
 * Flight of a thrown-out digit. It goes from the cell it stood in (`from`) through the point of release (`at`),
 * the sharper the throw (`velocity`, px/ms) the faster, and ends once a card of `size` is past the screen edge.
 */
export function tossPlan(o: { from: Point; at: Point; velocity: number; width: number; height: number; size: number }): TossPlan {
  const length = Math.hypot(o.at.x - o.from.x, o.at.y - o.from.y);
  const dx = length < 1 ? 1 : (o.at.x - o.from.x) / length;
  const dy = length < 1 ? 0 : (o.at.y - o.from.y) / length;
  const energy = Math.min(Math.max(o.velocity / FLICK, 0), 1);
  const speed = TOSS_SLOW + (TOSS_FAST - TOSS_SLOW) * energy;
  const toX = dx > 0 ? (o.width + o.size - o.at.x) / dx : dx < 0 ? (-o.size - o.at.x) / dx : Infinity;
  const toY = dy > 0 ? (o.height + o.size - o.at.y) / dy : dy < 0 ? (-o.size - o.at.y) / dy : Infinity;
  const distance = Math.max(Math.min(toX, toY), 0);
  return {
    x: o.at.x, y: o.at.y, dx, dy, speed,
    duration: (distance / speed) * 1000,
    hop: HOP_SLOW_MS + (HOP_FAST_MS - HOP_SLOW_MS) * energy,
    ball: o.size / 2,
  };
}

/** Where the ball is `ms` after the release: place on the sheet, height above it (0 on the paper, 1 the first peak) and roll in degrees. */
export function tossAt(plan: TossPlan, ms: number): TossState {
  const t = Math.min(Math.max(ms, 0), plan.duration);
  const travel = (t / 1000) * plan.speed;
  const hops = Math.floor(t / plan.hop);
  const u = t / plan.hop - hops;
  const peak = Math.max(HOP_DECAY ** hops, HOP_FLOOR);
  return {
    x: plan.x + plan.dx * travel,
    y: plan.y + plan.dy * travel,
    lift: peak * 4 * u * (1 - u),
    turn: (plan.dx < 0 ? -1 : 1) * (travel / (Math.PI * plan.ball)) * 360,
    done: ms >= plan.duration,
  };
}
