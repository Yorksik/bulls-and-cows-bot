// Pure friend rules shared by the server, the bot and the screens.
export const CHALLENGE_TTL_MS = 10 * 60 * 1000;
export const ACTIVE_DUEL_MS = 24 * 60 * 60 * 1000;

// A call to play burns out ten minutes after it was sent.
export function challengeOpen(createdAt: string, now: number) {
  return now - Date.parse(createdAt) < CHALLENGE_TTL_MS;
}

// A friend invitation carries the inviting player's id without dashes.
export const FRIEND_INVITE = /^[0-9a-f]{32}$/;
export const inviteToken = (playerId: string) => playerId.replace(/-/g, "");
export function invitePlayerId(token: string) {
  if (!FRIEND_INVITE.test(token)) return null;
  return [token.slice(0, 8), token.slice(8, 12), token.slice(12, 16), token.slice(16, 20), token.slice(20)].join("-");
}

export type FriendState = "called" | "playing" | "calling" | "idle";
export type Friend = {
  id: string;
  name: string;
  photo: string | null;
  wins: number;
  losses: number;
  state: FriendState;
  code: string | null;
};
export type FriendsState = { inviteUrl: string | null; token: string; friends: Friend[] };

const ORDER: FriendState[] = ["called", "playing", "calling", "idle"];
// Friends who need attention come first, the rest by name.
export function sortFriends(friends: Friend[]) {
  return [...friends].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || a.name.localeCompare(b.name));
}
