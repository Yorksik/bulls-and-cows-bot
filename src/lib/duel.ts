// Pure duel rules shared by the server and the screens.
export type DuelResult = "won" | "gave_up";
export type DuelMove = { digits: string; bulls: number; cows: number };
export type DuelSide = { moves: number; result: DuelResult | null };
export type DuelState = {
  code: string;
  mySecret: string | null;
  opponent: { name: string; photo: string | null } | null;
  opponentReady: boolean;
  myMoves: DuelMove[];
  opponentMoves: DuelMove[];
  myResult: DuelResult | null;
  opponentResult: DuelResult | null;
  outcome: "win" | "loss" | "draw" | null;
  opponentSecret: string | null;
  rematchCode: string | null;
  inviteUrl: string | null;
  // Set while a call sent to a friend is still unanswered.
  challenge: { name: string; expiresAt: string } | null;
};

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const DUEL_CODE = /^[A-HJ-NP-Z2-9]{6}$/;

export function makeDuelCode(bytes: Uint8Array) {
  return Array.from(bytes.slice(0, 6), (b) => ALPHABET[b % ALPHABET.length]).join("");
}

// Fewer moves wins, equal moves is a draw; giving up hands the win to the other player.
// Returns null while the slower player can still win or tie.
export function duelOutcome(a: DuelSide, b: DuelSide): "a" | "b" | "draw" | null {
  if (a.result === "gave_up" && b.result === "gave_up") return "draw";
  if (a.result === "gave_up") return "b";
  if (b.result === "gave_up") return "a";
  if (a.result === "won" && b.result === "won") return a.moves === b.moves ? "draw" : a.moves < b.moves ? "a" : "b";
  if (a.result === "won") return b.moves >= a.moves ? "a" : null;
  if (b.result === "won") return a.moves >= b.moves ? "b" : null;
  return null;
}
