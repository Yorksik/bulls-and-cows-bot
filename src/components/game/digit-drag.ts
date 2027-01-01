// Pure geometry for dragging a digit: decisions follow the visible card, not the finger.
export type Box = { left: number; top: number; width: number; height: number };
export type Point = { x: number; y: number };

export const DRAG_START = 14; // px of finger travel before a press becomes a drag
export const DRAG_SCALE = 1.15; // how much the card grows while it is carried
export const DRAG_REACH = 28; // px around a cell where the magnet starts
export const DRAG_SWITCH = 9; // px another cell must be closer by to take over
export const DRAG_CLEAR = 60; // px away from the row before a cell is emptied
export const DRAG_SETTLE_MS = 140;
export const DRAG_RISE_MS = 180;
export const TOSS_MS = 680; // a thrown-out digit crumples and leaves the screen

/** Horizontal flight of a thrown-out digit: past the nearer side edge, far enough for a card of `size` to leave the screen. */
export function tossFlight(x: number, width: number, size: number): number {
  return x < width / 2 ? -(x + size) : width - x + size;
}

/**
 * How far above the pointer the card's centre floats.
 * A finger hides what is under it, so the card's bottom edge stays a screen-relative gap above the touch;
 * a mouse or pen hides nothing, so the card stays under the cursor.
 * `card` is the visible (scaled) card height, `viewport` the shorter screen side, `contact` the touch height.
 */
export function dragLift(o: { touch: boolean; card: number; viewport: number; contact?: number }): number {
  if (!o.touch) return 0;
  const gap = Math.min(56, Math.max(40, o.viewport * 0.11));
  const finger = Math.min(o.contact ?? 0, 60) / 2 + 16;
  return Math.round(o.card / 2 + Math.max(gap, finger));
}

/**
 * Centre of the visible card. Near the top edge (`minY`) there is no room straight above the finger,
 * so the card swings sideways (`side`: 1 right, -1 left) and stays the same distance from the finger.
 */
export function dragCardCenter(x: number, y: number, lift: number, minY = -Infinity, side: 1 | -1 = 1): Point {
  if (y - lift >= minY) return { x, y: y - lift };
  const up = Math.max(y - minY, 0);
  return { x: x + side * Math.sqrt(lift * lift - up * up), y: y - up };
}

function boxCenter(b: Box): Point {
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}

/** Cell the card snaps to, or null. `prev` is kept until another cell is clearly closer. */
export function pickDropCell(p: Point, boxes: readonly Box[], prev: number | null): number | null {
  let best: number | null = null;
  let bestDist = Infinity;
  let prevDist: number | null = null;
  boxes.forEach((b, i) => {
    const c = boxCenter(b);
    const dx = Math.abs(p.x - c.x);
    const dy = Math.abs(p.y - c.y);
    if (dx > b.width / 2 + DRAG_REACH || dy > b.height / 2 + DRAG_REACH) return;
    const d = Math.hypot(dx, dy);
    if (i === prev) prevDist = d;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  if (prev !== null && prevDist !== null && best !== prev && prevDist - bestDist < DRAG_SWITCH) return prev;
  return best;
}

/** True when the card was carried clearly away from the row of cells. */
export function isFarFromCells(p: Point, boxes: readonly Box[]): boolean {
  if (boxes.length === 0) return false;
  const left = Math.min(...boxes.map((b) => b.left));
  const top = Math.min(...boxes.map((b) => b.top));
  const right = Math.max(...boxes.map((b) => b.left + b.width));
  const bottom = Math.max(...boxes.map((b) => b.top + b.height));
  const dx = Math.max(left - p.x, 0, p.x - right);
  const dy = Math.max(top - p.y, 0, p.y - bottom);
  return Math.hypot(dx, dy) > DRAG_CLEAR;
}

/** Cells after a drop. A miss changes nothing unless a cell's digit was carried far away. */
export function applyDrop(
  cells: readonly (string | null)[],
  digit: string,
  fromCell: number | null,
  target: number | null,
  far: boolean,
): (string | null)[] {
  const next = [...cells];
  if (fromCell !== null) {
    if (target === null) {
      if (far) next[fromCell] = null;
    } else if (target !== fromCell) {
      const a = next[fromCell] ?? null;
      next[fromCell] = next[target] ?? null;
      next[target] = a;
    }
  } else if (target !== null) {
    const k = next.indexOf(digit);
    if (k >= 0) next[k] = null;
    next[target] = digit;
  }
  return next;
}

/** Cell the displaced digit has to fly to when a drop swaps two cells; null when nothing is displaced. */
export function swapsInto(cells: readonly (string | null)[], fromCell: number | null, target: number | null): number | null {
  if (fromCell === null || target === null || target === fromCell) return null;
  return cells[target] ? fromCell : null;
}
