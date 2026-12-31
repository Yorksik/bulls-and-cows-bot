import { beforeEach, describe, expect, it, vi } from "vitest";

describe("clearing game annotations", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  it("clears every annotation in one save without changing digits, moves or results", async () => {
    const game = {
      id: "erase-test", secret: "9876", status: "playing",
      guesses: [{ digits: "1234", bulls: 0, cows: 1 }],
      marks: { "1": "no", "2": "yes", "3": "maybe", "4": "place", "0": "yes" },
    };
    const history = [{ id: "previous", moves: 5, result: "won", at: 1 }];
    localStorage.setItem("bc-state-v1", JSON.stringify({ game, history }));
    const { actions } = await import("./store");
    actions.ensureGame();
    const save = vi.spyOn(Storage.prototype, "setItem");
    actions.clearMarks();
    expect(save).toHaveBeenCalledTimes(1);
    const result = JSON.parse(localStorage.getItem("bc-state-v1") ?? "null");
    expect(result.game).toEqual({ ...game, marks: {} });
    expect(result.history).toEqual(history);
    save.mockRestore();
  });
});