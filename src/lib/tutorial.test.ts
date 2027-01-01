import { describe, expect, it } from "vitest";
import { freshPractice, practiceGuess, preparePractice, tutorialNext } from "./tutorial";

describe("tutorial rules", () => {
  it("automatically accepts each requested action, not unrelated actions", () => {
    expect(tutorialNext(0, "place")).toBe(1);
    expect(tutorialNext(0, "mark")).toBe(0);
    expect(tutorialNext(1, "swap")).toBe(2);
    expect(tutorialNext(1, "clear")).toBe(2);
    expect(tutorialNext(1, "place")).toBe(1);
    expect(tutorialNext(2, "send")).toBe(3);
    expect(tutorialNext(3, "send")).toBe(3);
    expect(tutorialNext(4, "mark")).toBe(5);
  });
  it("allows Next at all six steps, then finishes", () => {
    for (let i = 0; i < 5; i++) expect(tutorialNext(i, "next")).toBe(i + 1);
    expect(tutorialNext(5, "next")).toBeNull();
  });
  it("closes at any step and cannot advance a closed tutorial", () => {
    for (let i = 0; i < 6; i++) expect(tutorialNext(i, "close")).toBeNull();
    expect(tutorialNext(null, "place")).toBeNull();
  });
  it("prepares two unique digits for swap and four for sending when steps are skipped", () => {
    const swap = preparePractice(1, freshPractice());
    expect(swap.cells.filter(Boolean)).toHaveLength(2);
    const send = preparePractice(2, swap);
    expect(send.cells).toEqual(["4", "1", "2", "3"]);
    expect(new Set(send.cells).size).toBe(4);
  });
  it("provides a scored example containing both bulls and cows", () => {
    expect(preparePractice(3, freshPractice()).guesses).toEqual([{ digits: "4123", bulls: 1, cows: 2 }]);
  });
  it("scores a practice move without mutating its input or ending a real game", () => {
    const input = freshPractice();
    expect(practiceGuess(input, "4271").guesses).toEqual([{ digits: "4271", bulls: 4, cows: 0 }]);
    expect(input).toEqual(freshPractice());
  });
  it("keeps the player's practice digits and marks when Next prepares the send step", () => {
    const input = { ...freshPractice(), cells: ["9", null, "0", null], marks: { "9": "maybe" as const } };
    const next = preparePractice(2, input);
    expect(next.cells).toEqual(["9", "4", "0", "1"]);
    expect(next.marks).toEqual({ "9": "maybe" });
    expect(input.cells).toEqual(["9", null, "0", null]);
  });
  it("keeps an existing mixed result instead of adding another example", () => {
    const input = practiceGuess(freshPractice(), "4123");
    expect(preparePractice(3, input).guesses).toEqual(input.guesses);
    expect(input.guesses).toHaveLength(1);
  });
});