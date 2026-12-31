/** Browser-independent rules for the top digit strip's reversible eraser. */
export const ERASE_COMMIT = 0.7;
export type StripGesture = "pending" | "horizontal" | "drag";
export function stripGesture(dx: number, dy: number): StripGesture {
  if (Math.hypot(dx, dy) < 14) return "pending";
  if (Math.abs(dx) >= Math.abs(dy) * 1.6) return "horizontal";
  if (Math.abs(dy) >= Math.abs(dx) * 1.3) return "drag";
  return "pending";
}
export function startsEraser(dx: number, dy: number, elapsed: number): boolean {
  return dx >= 24 && dx >= Math.abs(dy) * 1.6 && dx / Math.max(1, elapsed) >= 0.45;
}
export function eraseProgress(x: number, left: number, width: number): number {
  return Math.max(0, Math.min(1, (x - left) / Math.max(1, width)));
}
/** Visible fraction of the original mark to the right of the moving eraser. */
export function markReveal(x: number, left: number, width: number): number {
  return 1 - eraseProgress(x, left, width);
}
export function commitsErase(progress: number, cancelled = false): boolean {
  return !cancelled && progress >= ERASE_COMMIT;
}
