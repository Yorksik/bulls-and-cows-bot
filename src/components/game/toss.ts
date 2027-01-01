// Pure physics of a digit thrown out of its cell: a light paper ball that hops across the table and stops.
// Two independent parts: the shadow slides along the table in a straight line, the ball hangs above it by `z`.
import type { Point } from "./digit-drag";

// ---- tuning -------------------------------------------------------------------------------------------------
export const TOSS_HEIGHT = 1.5; // peak of the first jump, in card sizes
export const TOSS_GRAVITY = 2000; // px/s²: lower = the paper hangs in the air longer
export const TOSS_BOUNCES = [1, 0.35, 0.1] as const; // height of each jump as a share of the first
export const TOSS_SLOW = 200; // px/s along the table when the digit was only carried out and let go
export const TOSS_FAST = 700; // px/s after a sharp flick
export const TOSS_FRICTION = 0.85; // share of the table speed lost, evenly, by the last landing; the rest stops dead
export const TOSS_SPIN = 620; // deg/s in the first jump (a sharp flick spins up to TOSS_SPIN_FLICK times faster)
export const TOSS_SPIN_FLICK = 1.6;
export const TOSS_SPIN_BOUNCE = [-0.7, -0.55] as const; // spin after each hit: the corners catch the table and it tumbles back
export const TOSS_SCALE_PEAK = 1.45; // ball size at the first peak (1 on the table)
export const TOSS_SHADOW_SCALE_PEAK = 0.65; // shadow size under the first peak (1 on the table)
export const TOSS_SHADOW_OPACITY = [0.5, 0.2] as const; // shadow on the table / under the first peak
export const TOSS_SQUASH = [1.15, 0.85] as const; // scaleX, scaleY right after a hit
export const TOSS_SQUASH_MS = 45;
export const TOSS_PUFF_MS = 150; // dust ring at each hit
export const TOSS_WOBBLE_MS = 420; // rocking in place after the last landing
export const TOSS_WOBBLE_DEG = 11;
export const TOSS_FADE_MS = 260; // then the ball fades from the sheet
export const TOSS_CRUMPLE_MS = 200; // the card turns into a paper ball while it already travels
export const TOSS_SHAPES = 3; // drawings of the ball, switched at every hit
// -------------------------------------------------------------------------------------------------------------

const FLICK = 2; // px/ms of finger speed that counts as the sharpest throw
const TRAIL_MS = 100; // how far back the finger's path counts as the throw
const STEP_MS = 4; // physics sub-step, so the flight is the same at any frame rate

export type Sample = { t: number; x: number; y: number };
export type TossPlan = {
  x: number; y: number; dx: number; dy: number;
  /** px/s along the table at release, and how much of it is lost per second */
  speed: number; slowdown: number;
  /** px of the first peak, ms in the air over all jumps, deg/s at release */
  height: number; air: number; spin: number;
};
export type TossState = {
  ms: number;
  /** Remaining fractional frame time, carried into the next fixed physics step. */
  pending: number;
  /** the shadow: px travelled along the table and the speed left */
  travel: number; speed: number;
  /** the ball: px above the table and vertical speed */
  z: number; vz: number;
  turn: number; spin: number;
  /** hits so far, and when the last one happened */
  hits: number; hitMs: number;
  /** ms since the last landing; -1 while still hopping */
  rest: number;
  done: boolean;
};
export type TossView = {
  /** where the shadow lies on the table */
  x: number; y: number;
  /** px the ball is drawn above it, and the same as a share of the first peak */
  z: number; lift: number;
  scale: number; scaleX: number; scaleY: number; turn: number; shape: number;
  shadowScale: number; shadowOpacity: number;
  /** of the whole thing, while it fades away at the end */
  opacity: number;
};

/** Finger speed in px/ms over the last moments before the release; 0 when it stood still. */
export function releaseSpeed(trail: readonly Sample[], end: Sample): number {
  const first = trail.find((s) => end.t - s.t <= TRAIL_MS && end.t > s.t);
  if (!first) return 0;
  return Math.hypot(end.x - first.x, end.y - first.y) / (end.t - first.t);
}

const launch = (height: number) => Math.sqrt(2 * TOSS_GRAVITY * height);

/**
 * Flight of a thrown-out digit. It goes from the cell it stood in (`from`) through the point of release (`at`),
 * the sharper the throw (`velocity`, px/ms) the further, and comes to rest on the screen (`margin` px from its edge).
 */
export function tossPlan(o: { from: Point; at: Point; velocity: number; width: number; height: number; size: number; margin?: number }): TossPlan {
  const length = Math.hypot(o.at.x - o.from.x, o.at.y - o.from.y);
  const dx = length < 1 ? 1 : (o.at.x - o.from.x) / length;
  const dy = length < 1 ? 0 : (o.at.y - o.from.y) / length;
  const energy = Math.min(Math.max(o.velocity / FLICK, 0), 1);
  const height = o.size * TOSS_HEIGHT;
  const air = TOSS_BOUNCES.reduce((sum, share) => sum + (2 * launch(height * share)) / TOSS_GRAVITY, 0) * 1000;
  // distance covered while the speed falls evenly by TOSS_FRICTION
  const reach = (air / 1000) * (1 - TOSS_FRICTION / 2);
  const margin = o.margin ?? o.size / 2;
  const toX = dx > 0 ? (o.width - margin - o.at.x) / dx : dx < 0 ? (margin - o.at.x) / dx : Infinity;
  const toY = dy > 0 ? (o.height - margin - o.at.y) / dy : dy < 0 ? (margin - o.at.y) / dy : Infinity;
  const room = Math.max(Math.min(toX, toY), 0);
  const speed = Math.min(TOSS_SLOW + (TOSS_FAST - TOSS_SLOW) * energy, room / reach);
  return {
    x: o.at.x, y: o.at.y, dx, dy, speed,
    slowdown: (speed * TOSS_FRICTION) / (air / 1000),
    height, air,
    spin: (dx < 0 ? -1 : 1) * TOSS_SPIN * (1 + (TOSS_SPIN_FLICK - 1) * energy),
  };
}

export function tossStart(plan: TossPlan): TossState {
  return { ms: 0, pending: 0, travel: 0, speed: plan.speed, z: 0, vz: launch(plan.height), turn: 0, spin: plan.spin, hits: 0, hitMs: -Infinity, rest: -1, done: false };
}

/** The flight `dt` ms later. Steps internally in small slices, so any frame rate gives the same flight. */
export function tossStep(plan: TossPlan, state: TossState, dt: number): TossState {
  const s = { ...state };
  s.pending += Math.max(dt, 0);
  while (s.pending >= STEP_MS && !s.done) {
    const ms = STEP_MS;
    const h = ms / 1000;
    s.pending -= ms;
    s.ms += ms;
    if (s.rest >= 0) {
      s.rest += ms;
      s.done = s.rest >= TOSS_WOBBLE_MS + TOSS_FADE_MS;
      continue;
    }
    // the shadow: straight along the table, slowing down evenly
    const speed = Math.max(s.speed - plan.slowdown * h, 0);
    s.travel += ((s.speed + speed) / 2) * h;
    s.speed = speed;
    // the ball: a parabola above it
    s.z += s.vz * h - (TOSS_GRAVITY * h * h) / 2;
    s.vz -= TOSS_GRAVITY * h;
    s.turn += s.spin * h;
    if (s.z <= 0 && s.vz < 0) {
      s.z = 0;
      s.hits += 1;
      s.hitMs = s.ms;
      const share = TOSS_BOUNCES[s.hits];
      if (share === undefined) {
        // the last landing: it stops dead and only rocks in place
        s.vz = 0;
        s.speed = 0;
        s.spin = 0;
        s.rest = 0;
      } else {
        s.vz = launch(plan.height * share);
        s.spin *= TOSS_SPIN_BOUNCE[s.hits - 1] ?? -0.5;
      }
    }
  }
  return s;
}

/** What to draw for a state: the shadow on the table and the ball above it. */
export function tossView(plan: TossPlan, s: TossState): TossView {
  const lift = plan.height > 0 ? Math.min(s.z / plan.height, 1) : 0;
  const squash = s.ms - s.hitMs < TOSS_SQUASH_MS;
  const rock = s.rest < 0 || s.rest >= TOSS_WOBBLE_MS
    ? 0
    : TOSS_WOBBLE_DEG * Math.sin((s.rest / TOSS_WOBBLE_MS) * Math.PI * 4) * (1 - s.rest / TOSS_WOBBLE_MS) ** 2;
  const fade = s.rest < TOSS_WOBBLE_MS ? 1 : Math.max(1 - (s.rest - TOSS_WOBBLE_MS) / TOSS_FADE_MS, 0);
  return {
    x: plan.x + plan.dx * s.travel,
    y: plan.y + plan.dy * s.travel,
    z: s.z,
    lift,
    scale: 1 + (TOSS_SCALE_PEAK - 1) * lift,
    scaleX: squash ? TOSS_SQUASH[0] : 1,
    scaleY: squash ? TOSS_SQUASH[1] : 1,
    turn: s.turn + rock,
    shape: s.hits % TOSS_SHAPES,
    shadowScale: 1 + (TOSS_SHADOW_SCALE_PEAK - 1) * lift,
    shadowOpacity: (TOSS_SHADOW_OPACITY[0] + (TOSS_SHADOW_OPACITY[1] - TOSS_SHADOW_OPACITY[0]) * lift) * fade,
    opacity: fade,
  };
}
