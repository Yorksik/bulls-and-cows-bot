import { useSyncExternalStore } from "react";
import { isMiss, makeSecret, markMiss, score, type FinishedGame, type Mark } from "./game";
import type { Lang } from "./i18n";

export type Guess = { digits: string; bulls: number; cows: number };
export type Game = {
  id: string;
  secret: string;
  guesses: Guess[];
  marks: Record<string, Mark>;
  status: "playing" | "won" | "gave_up";
};
export type Theme = "light" | "dark" | "system";
export type State = {
  tutorialSeen: boolean;
  theme: Theme;
  lang: Lang;
  game: Game | null;
  history: FinishedGame[];
  /** id of the last chat message the player has seen */
  chatSeen: number;
  /** duel code whose chat the player switched off */
  chatMuted: string | null;
};

const KEY = "bc-state-v1";
const DEFAULT: State = { tutorialSeen: false, theme: "system", lang: "ru", game: null, history: [], chatSeen: 0, chatMuted: null };

let state: State = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useAppState(): State {
  return useSyncExternalStore(
    (cb) => {
      load();
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      load();
      return state;
    },
    () => DEFAULT,
  );
}

export const actions = {
  setTutorialSeen: () => { load(); set({ tutorialSeen: true }); },
  setTheme: (theme: Theme) => set({ theme }),
  setLang: (lang: Lang) => set({ lang }),
  setChatSeen: (chatSeen: number) => {
    if (chatSeen > state.chatSeen) set({ chatSeen });
  },
  setChatMuted: (chatMuted: string | null) => set({ chatMuted }),
  newGame() {
    set({ game: { id: crypto.randomUUID(), secret: makeSecret(), guesses: [], marks: {}, status: "playing" } });
  },
  ensureGame() {
    load();
    if (!state.game) actions.newGame();
  },
  guess(digits: string) {
    const g = state.game;
    if (!g || g.status !== "playing") return;
    const r = score(g.secret, digits);
    const guesses = [...g.guesses, { digits, ...r }];
    const won = r.bulls === 4;
    const marks = isMiss(r) ? markMiss(g.marks, digits) : g.marks;
    const game: Game = { ...g, guesses, marks, status: won ? "won" : "playing" };
    set({
      game,
      history: won ? [...state.history, { id: g.id, moves: guesses.length, result: "won", at: Date.now() }] : state.history,
    });
  },
  giveUp() {
    const g = state.game;
    if (!g || g.status !== "playing") return;
    set({
      game: { ...g, status: "gave_up" },
      history: [...state.history, { id: g.id, moves: g.guesses.length, result: "gave_up", at: Date.now() }],
    });
  },
  clearMarks() {
    const g = state.game;
    if (g) set({ game: { ...g, marks: {} } });
  },
  setMark(digit: string, mark: Mark | null) {
    const g = state.game;
    if (!g) return;
    const marks = { ...g.marks };
    if (mark) marks[digit] = mark;
    else delete marks[digit];
    set({ game: { ...g, marks } });
  },
};
