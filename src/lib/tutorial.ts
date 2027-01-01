import { score, type Mark } from "./game";
import type { Guess } from "./store";

export const TUTORIAL_STEPS = ["place", "swap", "send", "result", "mark", "sheet"] as const;
export type TutorialEvent = "place" | "swap" | "clear" | "send" | "mark";
export type Practice = { cells: (string | null)[]; guesses: Guess[]; marks: Record<string, Mark> };
export const PRACTICE_SECRET = "4271";

export function tutorialNext(step: number | null, event: TutorialEvent | "next" | "close"): number | null {
  if (step === null || event === "close") return null;
  const expected = TUTORIAL_STEPS[step];
  const passes = event === "next" || event === expected || (expected === "swap" && event === "clear");
  return passes ? (step >= TUTORIAL_STEPS.length - 1 ? null : step + 1) : step;
}

export function freshPractice(): Practice {
  return { cells: [null, null, null, null], guesses: [], marks: {} };
}

/** Skipping a step leaves the next exercise ready, without touching the real game. */
export function preparePractice(step: number, practice: Practice): Practice {
  const cells = [...practice.cells];
  if (step === 1 || step === 2) {
    const required = step === 1 ? 2 : 4;
    for (let i = 0; i < required; i++) {
      if (!cells[i]) cells[i] = "4123".split("").find((d) => !cells.includes(d)) ?? null;
    }
  }
  let guesses = practice.guesses;
  if (step === 3 && !guesses.some((g) => g.bulls > 0 && g.cows > 0)) {
    guesses = [...guesses, { digits: "4123", ...score(PRACTICE_SECRET, "4123") }];
  }
  return { ...practice, cells, guesses };
}

export function practiceGuess(practice: Practice, digits: string): Practice {
  return { ...practice, cells: [null, null, null, null], guesses: [...practice.guesses, { digits, ...score(PRACTICE_SECRET, digits) }] };
}