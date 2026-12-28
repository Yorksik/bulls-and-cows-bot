export const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"] as const;

export type Mark = "no" | "yes" | "maybe" | "place";

export function makeSecret(rand: () => number = Math.random): string {
  const pool = [...DIGITS];
  let out = "";
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(rand() * pool.length);
    out += pool.splice(idx, 1)[0];
  }
  return out;
}

export function isValidGuess(g: string): boolean {
  return /^\d{4}$/.test(g) && new Set(g).size === 4;
}

export function score(secret: string, guess: string): { bulls: number; cows: number } {
  let bulls = 0;
  let cows = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) bulls++;
    else if (secret.includes(guess[i]!)) cows++;
  }
  return { bulls, cows };
}

/** A clean miss: none of the four digits is in the number. */
export function isMiss(result: { bulls: number; cows: number }): boolean {
  return result.bulls === 0 && result.cows === 0;
}

/** After a clean miss every digit of the move is known to be absent, whatever it was marked before. */
export function markMiss(marks: Record<string, Mark>, digits: string): Record<string, Mark> {
  const next = { ...marks };
  for (const d of digits) next[d] = "no";
  return next;
}

export function chartAxisRange(histogram: Record<number, number>) {
  const keys = Object.keys(histogram)
    .map(Number)
    .filter((k) => Number.isFinite(k));
  if (!keys.length) return { from: 1, to: 8 };
  const from = Math.min(...keys);
  const to = Math.max(...keys);
  return { from, to };
}

export function chartYAxisValues(histogram: Record<number, number>) {
  return [...new Set(Object.values(histogram).filter((value) => Number.isFinite(value) && value > 0))].sort(
    (a, b) => a - b,
  );
}

export type FinishedGame = { id: string; moves: number; result: "won" | "gave_up"; at: number };

export function computeStats(games: FinishedGame[]) {
  const won = games.filter((g) => g.result === "won");
  const moves = won.map((g) => g.moves);
  const histogram: Record<number, number> = {};
  for (const m of moves) histogram[m] = (histogram[m] ?? 0) + 1;
  return {
    total: games.length,
    wins: won.length,
    gaveUp: games.length - won.length,
    avg: moves.length ? Math.round((moves.reduce((a, b) => a + b, 0) / moves.length) * 1000) / 1000 : null,
    shortest: moves.length ? Math.min(...moves) : null,
    longest: moves.length ? Math.max(...moves) : null,
    histogram,
  };
}
