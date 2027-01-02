import type { FinishedGame } from "@/lib/game";

/** Only the latest game can establish a new shortest winning game; ties are not records. */
export function isNewRecord(history: FinishedGame[]): boolean {
  const latest = history[history.length - 1];
  if (!latest || latest.result !== "won") return false;
  return history.slice(0, -1).every(game => game.result !== "won" || latest.moves < game.moves);
}