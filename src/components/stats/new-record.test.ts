import { describe, expect, it } from "vitest";
import type { FinishedGame } from "@/lib/game";
import { isNewRecord } from "./new-record";

const win = (moves: number): FinishedGame => ({ id: String(moves), moves, result: "won", at: moves });
describe("new shortest winning record", () => {
  it("circles the first win and a strictly improved winning result", () => {
    expect(isNewRecord([win(5)])).toBe(true);
    expect(isNewRecord([win(5), win(3)])).toBe(true);
  });
  it("does not circle ties, worse results, empty history or surrender", () => {
    expect(isNewRecord([])).toBe(false);
    expect(isNewRecord([win(5), win(5)])).toBe(false);
    expect(isNewRecord([win(3), win(5)])).toBe(false);
    expect(isNewRecord([win(5), { ...win(1), result: "gave_up" }])).toBe(false);
  });
  it("does not treat a surrendered game as a previous record", () => {
    expect(isNewRecord([{ ...win(1), result: "gave_up" }, win(5)])).toBe(true);
  });
});