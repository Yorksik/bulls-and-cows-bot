// Pure geometry for dragging a digit: decisions follow the visible card, not the finger.
export type Box = { left: number; top: number; width: number; height: number };
export type Point = { x: number; y: number };

export const DRAG_START = 14; // px of finger travel before a press becomes a drag
export const DRAG_LIFT = 48; // px the card floats above the finger
export const DRAG_REACH = 28; // px around a cell where the magnet starts
export const DRAG_SWITCH = 9; // px another cell must be closer by to take over
export const DRAG_CLEAR = 60; // px away from the row before a cell is emptied
export const DRAG_SETTLE_MS = 140;

export function dragCardCenter(x: number, y: number): Point {
  return { x, y: y - DRAG_LIFT };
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
