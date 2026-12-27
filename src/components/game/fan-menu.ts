// Ring-sector fan that opens from the pressed digit or cell.
// Drawn sectors and gesture hit areas share this screen-space geometry.
// Angles are in degrees, clockwise on screen: 0 = right, 90 = down, 180 = left.
export type FanPrefer = "side" | "down";
export type FanSector = { ring: number; from: number; to: number; r0: number; r1: number; cx: number; cy: number };
export type FanLayout = { x: number; y: number; inner: number; outer: number; direction: number; span: number; sectors: FanSector[] };
export type FanInput = { rings: readonly number[]; x: number; y: number; width: number; height: number; safeTop?: number; prefer?: FanPrefer };

const RAD = Math.PI / 180;
/** Gap between the pressed spot and the first ring, so the finger does not cover it. */
export const FAN_INNER = 50;
const INNER = FAN_INNER;
/** Clock positions where a sideways fan starts: 11 o'clock for the left half, 1 o'clock for the right half. */
export const FAN_START_LEFT = -120;
export const FAN_START_RIGHT = -60;
const EDGE = 4;
/** A release just past the outer ring still counts as that ring. */
const OUTER_SLACK = 14;

export function fanPreferred(prefer: FanPrefer, x: number, width: number, digits: boolean) {
  if (prefer === "side") {
    // Left half: the fan starts at 11 o'clock and sweeps clockwise; right half: from 1 o'clock counter-clockwise.
    const span = digits ? 140 : 120;
    return { direction: x < width / 2 ? FAN_START_LEFT + span / 2 : FAN_START_RIGHT - span / 2, span };
  }
  const f = x / width;
  if (f < 0.33) return { direction: 45, span: 105 };
  if (f > 0.67) return { direction: 135, span: 105 };
  return { direction: 90, span: 115 };
}

function overflow(x: number, y: number, outer: number, direction: number, span: number, width: number, height: number, safeTop: number) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const add = (r: number, a: number) => {
    const px = x + Math.cos(a * RAD) * r, py = y + Math.sin(a * RAD) * r;
    minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  };
  const from = direction - span / 2;
  for (let a = 0; a <= span; a += 5) add(outer, from + a);
  add(outer, from + span);
  add(INNER, from); add(INNER, from + span);
  return Math.max(0, EDGE - minX) + Math.max(0, maxX - (width - EDGE)) + Math.max(0, safeTop - minY) + Math.max(0, maxY - (height - 8));
}

export function fanLayout({ rings, x, y, width, height, safeTop = 8, prefer = "side" }: FanInput): FanLayout {
  const digits = rings.length > 2;
  const { direction: wanted, span } = fanPreferred(prefer, x, width, digits);
  const [maxT, minT] = digits ? [52, 40] : [56, 44];
  let best = { score: Infinity, direction: wanted, thickness: maxT };
  for (let thickness = maxT; thickness >= minT; thickness -= 4) {
    for (let step = 0; step <= 36; step++) {
      for (const sign of step === 0 ? [1] : [1, -1]) {
        const direction = wanted + sign * step * 5;
        const over = overflow(x, y, INNER + thickness * rings.length, direction, span, width, height, safeTop);
        // Staying on screen matters most, then keeping the agreed direction, then size.
        const score = over * 1000 + step * 5 + (maxT - thickness);
        if (score < best.score) best = { score, direction, thickness };
      }
    }
  }
  const { direction, thickness } = best;
  const from = direction - span / 2;
  const dx = Math.cos(direction * RAD), dy = Math.sin(direction * RAD);
  // Read left to right in fans that open up or down, top to bottom in fans that open sideways.
  const reversed = Math.abs(dy) > Math.abs(dx) + 1e-9 ? dy > 0 : dx < 0;
  const sectors: FanSector[] = [];
  rings.forEach((count, ring) => {
    const r0 = INNER + ring * thickness, r1 = r0 + thickness, step = span / count;
    for (let i = 0; i < count; i++) {
      const slot = reversed ? count - 1 - i : i;
      const a0 = from + slot * step, mid = (a0 + step / 2) * RAD, r = (r0 + r1) / 2;
      sectors.push({ ring, from: a0, to: a0 + step, r0, r1, cx: x + Math.cos(mid) * r, cy: y + Math.sin(mid) * r });
    }
  });
  return { x, y, inner: INNER, outer: INNER + thickness * rings.length, direction, span, sectors };
}

export function fanTargetAt(layout: FanLayout, disabled: readonly boolean[], px: number, py: number) {
  const r = Math.hypot(px - layout.x, py - layout.y);
  if (r < layout.inner || r > layout.outer + OUTER_SLACK) return null;
  const angle = Math.atan2(py - layout.y, px - layout.x) / RAD;
  const index = layout.sectors.findIndex((s) => {
    const rel = (((angle - s.from) % 360) + 360) % 360;
    return rel < s.to - s.from && r >= s.r0 && (r < s.r1 || s.r1 === layout.outer);
  });
  return index < 0 || disabled[index] ? null : index;
}

/** SVG outline of one ring sector. */
export function fanSectorPath(layout: FanLayout, s: FanSector, grow = 0) {
  const p = (r: number, a: number) => `${(layout.x + Math.cos(a * RAD) * r).toFixed(1)} ${(layout.y + Math.sin(a * RAD) * r).toFixed(1)}`;
  const r0 = s.r0 + grow, r1 = s.r1 + grow;
  return `M${p(r0, s.from)} L${p(r1, s.from)} A${r1} ${r1} 0 0 1 ${p(r1, s.to)} L${p(r0, s.to)} A${r0} ${r0} 0 0 0 ${p(r0, s.from)} Z`;
}
