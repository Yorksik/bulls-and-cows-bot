import { describe, expect, it } from "vitest";
import { challengeOpen, invitePlayerId, inviteToken, sortFriends, type Friend } from "./friends";
import { friendInvite } from "./telegram-bot";

const sent = "2026-12-28T12:00:00.000Z";
const friend = (name: string, state: Friend["state"]): Friend => ({ id: name, name, photo: null, wins: 0, losses: 0, state, code: null });

describe("friends", () => {
  it("keeps a call to play open for ten minutes and no longer", () => {
    expect(challengeOpen(sent, Date.parse("2026-12-28T12:09:59.000Z"))).toBe(true);
    expect(challengeOpen(sent, Date.parse("2026-12-28T12:10:00.000Z"))).toBe(false);
  });
  it("turns a player id into an invitation and back", () => {
    const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
    expect(invitePlayerId(inviteToken(id))).toBe(id);
    expect(invitePlayerId("not-an-invite")).toBeNull();
  });
  it("reads friend invitations from the bot start command", () => {
    expect(friendInvite("/start f_0f8fad5bd9cb469fa16570867728950e")).toBe("0f8fad5bd9cb469fa16570867728950e");
    expect(friendInvite("/start d_ABC234")).toBeNull();
    expect(friendInvite("/start f_short")).toBeNull();
  });
  it("lists incoming calls first, then running games, sent calls and the rest by name", () => {
    const sorted = sortFriends([friend("Яна", "idle"), friend("Борис", "calling"), friend("Аня", "idle"), friend("Вера", "playing"), friend("Глеб", "called")]);
    expect(sorted.map((f) => f.name)).toEqual(["Глеб", "Вера", "Борис", "Аня", "Яна"]);
  });
});
