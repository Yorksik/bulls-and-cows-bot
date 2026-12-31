export const SHEET_STOPS = [32, 80, 192] as const;

export function emphasizeLatestMove(overflow: boolean, width: number, index: number, count: number) {
  return overflow && width < 40 && index === count - 1;
}

export function sheetReveal(width: number) {
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  return { results: clamp((width - SHEET_STOPS[0]) / (SHEET_STOPS[1] - SHEET_STOPS[0])), digits: clamp((width - SHEET_STOPS[1]) / (SHEET_STOPS[2] - SHEET_STOPS[1])) };
}

export function gestureAxis(dx: number, dy: number): "x" | "y" | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return null;
  return Math.abs(dx) > Math.abs(dy) ? "x" : "y";
}

export function settleSheet(position: number, dx: number, duration: number, stops: readonly number[] = SHEET_STOPS) {
  if (Math.abs(dx) <= 4) return (position + 1) % SHEET_STOPS.length;
  // A deliberate swipe always follows its direction, even across a wide stop.
  if (Math.abs(dx) >= 18 && Math.abs(dx) / Math.max(duration, 1) >= 0.2) {
    return Math.max(0, Math.min(SHEET_STOPS.length - 1, position + (dx > 0 ? 1 : -1)));
  }
  const width = (stops[position] ?? SHEET_STOPS[0]) + dx;
  return stops.reduce<number>((best, stop, i) =>
    Math.abs(stop - width) < Math.abs((stops[best] ?? SHEET_STOPS[0]) - width) ? i : best, 0);
}

// How far the top corner of the sheet folds over: grows with the pull and stops at a small fold.
export function sheetCurl(dx: number) {
  return Math.max(0, Math.min(1, Math.abs(dx) / 40));
}
