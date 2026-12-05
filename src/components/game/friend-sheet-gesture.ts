export const SHEET_STOPS = [32, 80, 192] as const;

export function settleSheet(position: number, dx: number, duration: number) {
  if (Math.abs(dx) <= 4) return (position + 1) % SHEET_STOPS.length;
  // A deliberate swipe always follows its direction, even across a wide stop.
  if (Math.abs(dx) >= 18 && Math.abs(dx) / Math.max(duration, 1) >= 0.2) {
    return Math.max(0, Math.min(SHEET_STOPS.length - 1, position + (dx > 0 ? 1 : -1)));
  }
  const width = (SHEET_STOPS[position] ?? SHEET_STOPS[0]) + dx;
  return SHEET_STOPS.reduce<number>((best, stop, i) =>
    Math.abs(stop - width) < Math.abs((SHEET_STOPS[best] ?? SHEET_STOPS[0]) - width) ? i : best, 0);
}