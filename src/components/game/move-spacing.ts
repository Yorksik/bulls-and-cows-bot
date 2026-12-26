/** Compare against the roomy layout, independent of an in-flight gap animation. */
export function moveSpacing(available: number, rowHeights: number[], padding: number, alreadyCompact: boolean): 5 | 8 {
  const needed = rowHeights.reduce((sum, height) => sum + height, 0) + Math.max(0, rowHeights.length - 1) * 8 + padding;
  return alreadyCompact || needed > available ? 5 : 8;
}