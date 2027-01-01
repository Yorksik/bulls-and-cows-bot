/** Browser-independent rules for the top digit strip's reversible eraser. */
export const ERASE_COMMIT = 0.7;
export type StripGesture = "pending" | "horizontal" | "drag";
export type EraseDirection = 1 | -1;
export function stripGesture(dx: number, dy: number): StripGesture {
  if (Math.hypot(dx, dy) < 14) return "pending";
  if (Math.abs(dx) >= Math.abs(dy) * 1.6) return "horizontal";
  if (Math.abs(dy) >= Math.abs(dx) * 1.3) return "drag";
  return "pending";
}
export function startsEraser(dx: number, dy: number, elapsed: number): boolean {
  return Math.abs(dx) >= 24 && Math.abs(dx) >= Math.abs(dy) * 1.6 && Math.abs(dx) / Math.max(1, elapsed) >= 0.45;
}
export function eraseProgress(x: number, left: number, width: number, direction: EraseDirection = 1): number {
  const fraction = Math.max(0, Math.min(1, (x - left) / Math.max(1, width)));
  return direction === 1 ? fraction : 1 - fraction;
}
/** How far left of the finger the eraser runs, so that the finger does not hide it. */
export const ERASER_LEAD = 18;
/** Where the eraser rubs for a finger at `x`; it catches up near the right end so the last digit can be erased too. */
export function eraserX(x: number, left: number, width: number): number {
  const right = left + width;
  const finger = Math.max(left, Math.min(right, x));
  return Math.max(left, finger - Math.min(ERASER_LEAD, (right - finger) / 2));
}
/** Blur in px of a top-row digit: grows as the eraser passes over it and goes back with it. */
export function eraseBlur(reveal: number): number {
  return (1 - reveal) * 1.4;
}
/** Visible fraction on the untouched side; direction stays fixed until release. */
export function markReveal(x: number, left: number, width: number, direction: EraseDirection = 1): number {
  return 1 - eraseProgress(x, left, width, direction);
}
export function commitsErase(progress: number, cancelled = false): boolean {
  return !cancelled && progress >= ERASE_COMMIT;
}
