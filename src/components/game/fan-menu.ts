// Rendered targets and gesture hit areas share the same screen-space geometry.
export type FanTarget = { x: number; y: number; size: number };
export function fanLayout(count: number, x: number, y: number, width: number, height: number, safeTop = 8) {
  const digits = count > 5;
  const w = Math.min(312, width - 8);
  const h = digits ? 270 : 230;
  const left = Math.max(4, Math.min(x - w / 2, width - w - 4));
  const top = Math.max(safeTop, Math.min(y - h - 24, height - h - 8));
  const pivot = { x: w / 2, y: digits ? 212 : 158 };
  const targets: FanTarget[] = Array.from({ length: count }, (_, i) => {
    const radius = digits ? (i < 5 ? 136 : 78) : 112;
    const spread = digits ? 76 : 65;
    const angle = (-spread + (i % 5) * spread / 2) * Math.PI / 180;
    return { x: left + pivot.x + Math.sin(angle) * radius, y: top + pivot.y - Math.cos(angle) * radius, size: 44 };
  });
  return { left, top, width: w, height: h, pivot, targets };
}
export function fanTargetAt(targets: readonly FanTarget[], disabled: readonly boolean[], x: number, y: number) {
  const index = targets.findIndex((t) => Math.abs(x - t.x) <= t.size / 2 && Math.abs(y - t.y) <= t.size / 2);
  return index < 0 || disabled[index] ? null : index;
}
