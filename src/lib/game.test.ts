import { describe, expect, it } from "vitest";
import { chartAxisRange, computeStats, isValidGuess, makeSecret, score } from "./game";

describe("game rules", () => {
  it("secret has 4 distinct digits and may start with 0", () => {
    for (let i = 0; i < 200; i++) expect(isValidGuess(makeSecret())).toBe(true);
    // rand=0.99 picks last of pool ("0") first
    expect(makeSecret(() => 0.99)[0]).toBe("0");
  });
  it("rejects repeated digits", () => {
    expect(isValidGuess("1123")).toBe(false);
    expect(isValidGuess("0123")).toBe(true);
  });
  it("counts bulls and cows", () => {
    expect(score("7364", "6597")).toEqual({ bulls: 0, cows: 2 });
    expect(score("7364", "7346")).toEqual({ bulls: 2, cows: 2 });
    expect(score("7364", "7364")).toEqual({ bulls: 4, cows: 0 });
  });
  it("stats exclude surrenders from averages and histogram", () => {
    const s = computeStats([
      { id: "a", moves: 5, result: "won", at: 1 },
      { id: "b", moves: 7, result: "won", at: 2 },
      { id: "c", moves: 3, result: "gave_up", at: 3 },
    ]);
    expect(s).toMatchObject({ total: 3, wins: 2, gaveUp: 1, avg: 6, shortest: 5, longest: 7 });
    expect(s.histogram).toEqual({ 5: 1, 7: 1 });
  });
  it("rounds the average winning move count to three decimal places", () => {
    const s = computeStats([
      { id: "a", moves: 5, result: "won", at: 1 },
      { id: "b", moves: 6, result: "won", at: 2 },
      { id: "c", moves: 8, result: "won", at: 3 },
    ]);
    expect(s.avg).toBe(6.333);
  });
  it("chart axis runs strictly from the shortest to the longest win", () => {
    expect(chartAxisRange({ 5: 1, 7: 1 })).toEqual({ from: 5, to: 7 });
  });
  it("chart axis has only one division when all wins have the same move count", () => {
    expect(chartAxisRange({ 12: 2 })).toEqual({ from: 12, to: 12 });
  });
  it("chart axis keeps a fallback for empty statistics", () => {
    expect(chartAxisRange({})).toEqual({ from: 1, to: 8 });
  });
});
