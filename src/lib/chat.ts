// Pure duel-chat rules shared by the server and the screens.
export const CHAT_MAX = 500;
// At most CHAT_BURST messages per CHAT_WINDOW_MS from one player.
export const CHAT_BURST = 8;
export const CHAT_WINDOW_MS = 10_000;
export const STICKERS = ["bull", "cow", "up", "down"] as const;
export const PHRASES = ["hi", "luck", "close", "gg", "rematch"] as const;
export type Sticker = (typeof STICKERS)[number];
export type Phrase = (typeof PHRASES)[number];
export type ChatKind = "text" | "phrase" | "sticker" | "event";
export type ChatMessage = { id: number; mine: boolean; kind: ChatKind; body: string; at: string };
export type ChatState = {
  /** The duel the chat belongs to; null while the player has no duel with a friend. */
  code: string | null;
  opponent: { name: string; photo: string | null } | null;
  messages: ChatMessage[];
};

// Returns the body to store, or null when a player may not send it.
export function chatBody(kind: string, body: string): string | null {
  if (kind === "sticker") return (STICKERS as readonly string[]).includes(body) ? body : null;
  if (kind === "phrase") return (PHRASES as readonly string[]).includes(body) ? body : null;
  if (kind !== "text") return null;
  const text = body.trim();
  return text.length > 0 && text.length <= CHAT_MAX ? text : null;
}

// Messages from the opponent that arrived after the last one the player has seen.
export function unreadCount(messages: ChatMessage[], seen: number): number {
  return messages.filter((m) => !m.mine && m.kind !== "event" && m.id > seen).length;
}
