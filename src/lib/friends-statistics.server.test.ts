import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ identify: vi.fn(), playerId: vi.fn(), rpc: vi.fn(), from: vi.fn() }));
vi.mock("./duel.server", () => ({ identify: mocks.identify, playerId: mocks.playerId, DuelError: class extends Error {}, befriend: vi.fn(), botInfo: vi.fn(), insertDuel: vi.fn() }));
vi.mock("./duel-tables.server", () => ({ duelDb: () => ({ from: mocks.from }) }));
vi.mock("./telegram-bot.server", () => ({ telegramCall: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc } }));
import { getFriendStatistics } from "./friends.server";
const side = { wins: 0, gaveUp: 0, histogram: {}, avg: null, shortest: null, longest: null };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.identify.mockResolvedValue({ id: -1 });
  mocks.playerId.mockResolvedValue("me");
  mocks.from.mockImplementation((table: string) => {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: { low_id: "friend" }, error: null }), single: async () => ({ data: { name: "Анна" }, error: null }) };
    return chain;
  });
  mocks.rpc.mockResolvedValue({ data: { total: 0, draws: 0, me: side, friend: side, recent: [], secret: "must not return" }, error: null });
});
describe("private friend statistics", () => {
  it("verifies launch data before reading any game statistics", async () => {
    mocks.identify.mockRejectedValue(new Error("auth"));
    await expect(getFriendStatistics("bad", "friend")).rejects.toThrow("auth");
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects access for a player who is not this player's friend", async () => {
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }) });
    await expect(getFriendStatistics("dev:1", "stranger")).rejects.toThrow("not_friend");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("requests only the verified pair and returns statistics without secrets", async () => {
    const stats = await getFriendStatistics("dev:1", "friend");
    expect(mocks.rpc).toHaveBeenCalledWith("friend_statistics", { me: "me", friend: "friend" });
    expect(stats).toEqual({ total: 0, draws: 0, me: side, friend: side, recent: [], name: "Анна" });
  });
});
