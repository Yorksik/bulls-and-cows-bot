import { describe, expect, it } from "vitest";
import { DUEL_CODE, duelOutcome, makeDuelCode } from "./duel";

describe("duel outcome", () => {
  it("gives the win to the player who needed fewer moves", () => {
    expect(duelOutcome({ moves: 5, result: "won" }, { moves: 7, result: "won" })).toBe("a");
    expect(duelOutcome({ moves: 8, result: "won" }, { moves: 6, result: "won" })).toBe("b");
  });
  it("is a draw when both needed the same number of moves", () => {
    expect(duelOutcome({ moves: 6, result: "won" }, { moves: 6, result: "won" })).toBe("draw");
  });
  it("stays open while the other player can still win or tie", () => {
    expect(duelOutcome({ moves: 6, result: "won" }, { moves: 4, result: null })).toBeNull();
    expect(duelOutcome({ moves: 3, result: null }, { moves: 2, result: null })).toBeNull();
  });
  it("ends as soon as the other player has used as many moves without guessing", () => {
    expect(duelOutcome({ moves: 6, result: "won" }, { moves: 6, result: null })).toBe("a");
  });
  it("hands the win to the other player on giving up", () => {
    expect(duelOutcome({ moves: 2, result: "gave_up" }, { moves: 9, result: null })).toBe("b");
    expect(duelOutcome({ moves: 2, result: "gave_up" }, { moves: 1, result: "gave_up" })).toBe("draw");
  });
  it("makes invite codes the join form accepts", () => {
    expect(makeDuelCode(new Uint8Array([0, 31, 32, 255, 7, 100, 9]))).toMatch(DUEL_CODE);
  });
});
