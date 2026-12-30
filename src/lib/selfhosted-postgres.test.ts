// Runs the real duel, friends, chat and bot-receipt code against PostgreSQL in the self-hosted mode.
// Skipped unless TEST_DATABASE_URL points to a throwaway database already migrated with scripts/migrate.mjs:
//   TEST_DATABASE_URL=postgres://postgres:pw@localhost:5432/bulls_test bunx vitest run src/lib/selfhosted-postgres.test.ts
import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env["TEST_DATABASE_URL"];
const token = "123456:integration-token";

function launchData(id: number, name: string) {
  const fields = { auth_date: String(Math.floor(Date.now() / 1000)), query_id: "q", user: JSON.stringify({ id, first_name: name }) };
  const check = Object.entries(fields).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("\n");
  const hash = createHmac("sha256", createHmac("sha256", "WebAppData").update(token).digest()).update(check).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

describe.skipIf(!url)("self-hosted PostgreSQL", () => {
  // Above the 32-bit range, like real Telegram ids, and new on every run.
  const base = 5_000_000_000 + Math.floor(Math.random() * 1_000_000_000);
  const anna = launchData(base, "Анна");
  const max = launchData(base + 1, "Максим");
  const fetchMock = vi.fn(async (_url?: unknown, _init?: unknown) => new Response(JSON.stringify({ ok: true }), { status: 200 }));

  beforeAll(() => {
    vi.stubEnv("APP_MODE", "selfhosted");
    vi.stubEnv("DATABASE_URL", url ?? "");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", token);
    vi.stubEnv("TELEGRAM_BOT_USERNAME", "test_bot");
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "hook-secret");
    vi.stubEnv("TELEGRAM_GAME_URL", "https://game.example");
    vi.stubGlobal("fetch", fetchMock);
  });
  afterAll(async () => {
    const { closeSql } = await import("./pg-client.server");
    await closeSql();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("plays a whole duel, with friends, chat and statistics", async () => {
    const duel = await import("./duel.server");
    const friends = await import("./friends.server");
    const chat = await import("./chat.server");

    const { code } = await duel.createDuel(anna);
    const waiting = await duel.getDuel(anna, code);
    expect(waiting).toMatchObject({ code, opponent: null, mySecret: null, inviteUrl: `https://t.me/test_bot?start=d_${code}` });
    await expect(duel.getDuel(max, code)).rejects.toThrow("not_member");
    await expect(duel.getDuel(anna, "ZZZZZZ")).rejects.toThrow("not_found");

    expect(await duel.joinDuel(max, code)).toEqual({ code });
    expect((await duel.getDuel(anna, code)).opponent).toEqual({ name: "Максим", photo: null });

    await duel.setDuelSecret(anna, code, "1234");
    // A number is chosen once: the second request does not replace it.
    expect((await duel.setDuelSecret(anna, code, "9876")).mySecret).toBe("1234");
    const ready = await duel.setDuelSecret(max, code, "5678");
    expect(ready).toMatchObject({ mySecret: "5678", opponentReady: true, opponentSecret: null });

    const miss = await duel.guessDuel(anna, code, "5687");
    expect(miss.myMoves).toEqual([{ digits: "5687", bulls: 2, cows: 2 }]);
    expect(miss.outcome).toBeNull();
    await duel.guessDuel(max, code, "4321");
    expect((await duel.getDuel(max, code)).opponentMoves).toEqual([{ digits: "5687", bulls: 2, cows: 2 }]);
    await duel.guessDuel(anna, code, "5678");
    const lost = await duel.guessDuel(max, code, "1243");
    expect(lost).toMatchObject({ outcome: "loss", opponentSecret: "1234", opponentResult: "won" });
    expect(await duel.getDuel(anna, code)).toMatchObject({ outcome: "win", myResult: "won" });

    const list = await friends.getFriends(anna);
    expect(list.inviteUrl).toBe(`https://t.me/test_bot?start=f_${list.token}`);
    expect(list.friends).toHaveLength(1);
    const friend = list.friends[0];
    expect(friend).toMatchObject({ name: "Максим", wins: 1, losses: 0, state: "idle" });
    const friendId = friend?.id ?? "";

    const stats = await friends.getFriendStatistics(anna, friendId);
    expect(stats).toMatchObject({ name: "Максим", total: 1, draws: 0, me: { wins: 1, histogram: { "2": 1 }, avg: 2, shortest: 2 }, friend: { wins: 0 } });
    expect(stats.recent[0]).toMatchObject({ code, outcome: "win", myMoves: 2, friendMoves: 2 });
    expect(Number.isNaN(Date.parse(stats.recent[0]?.at ?? ""))).toBe(false);

    const thread = await chat.sendChat(anna, "text", "  привет  ");
    expect(thread.messages.map((m) => [m.kind, m.body, m.mine])).toEqual([["event", "start", true], ["event", "won:2", true], ["text", "привет", true]]);
    expect(typeof thread.messages[0]?.id).toBe("number");
    expect(Number.isNaN(Date.parse(thread.messages[0]?.at ?? ""))).toBe(false);
    expect((await chat.getChat(max)).messages.at(-1)).toMatchObject({ kind: "text", body: "привет", mine: false });
    await expect(chat.sendChat(anna, "sticker", "nope")).rejects.toThrow("closed");

    const again = await duel.rematchDuel(anna, code);
    expect(await duel.rematchDuel(max, code)).toEqual(again);
    expect((await friends.getFriends(max)).friends[0]).toMatchObject({ state: "playing", code: again.code, wins: 0, losses: 1 });
    await duel.giveUpDuel(max, again.code);
    expect(await duel.getDuel(anna, again.code)).toMatchObject({ outcome: "win", opponentResult: "gave_up" });

    // A call to a friend: the bot is asked to notify, the friend sees the call and declines it.
    fetchMock.mockClear();
    const call = await friends.challengeFriend(anna, friendId);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`https://api.telegram.org/bot${token}/sendMessage`);
    expect(await friends.challengeFriend(anna, friendId)).toEqual(call);
    expect((await friends.getFriends(max)).friends[0]).toMatchObject({ state: "called", code: call.code });
    expect(await friends.declineChallenge(max, call.code)).toEqual({ ok: true });
    expect((await friends.getFriends(anna)).friends[0]).toMatchObject({ state: "idle", wins: 2 });

    expect(await friends.removeFriend(anna, friendId)).toEqual({ ok: true });
    expect((await friends.getFriends(anna)).friends).toEqual([]);
    await expect(friends.getFriendStatistics(anna, friendId)).rejects.toThrow("not_friend");
    expect(await friends.addFriend(anna, (await friends.getFriends(max)).token)).toEqual({ added: true });
    expect((await friends.getFriends(max)).friends).toHaveLength(1);
  });

  it("answers a repeated Telegram update once", async () => {
    const { Route } = await import("@/routes/api/public/telegram/webhook");
    const handlers = Route.options.server?.handlers as unknown as { POST: (ctx: { request: Request }) => Promise<Response> };
    const update = { update_id: base, message: { chat: { id: base, type: "private" }, text: "/start" } };
    const post = () =>
      handlers.POST({
        request: new Request("https://game.example/api/public/telegram/webhook", {
          method: "POST",
          headers: { "X-Telegram-Bot-Api-Secret-Token": "hook-secret", "Content-Type": "application/json" },
          body: JSON.stringify(update),
        }),
      });
    fetchMock.mockClear();
    expect((await post()).status).toBe(200);
    expect((await post()).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports a healthy database", async () => {
    const { Route } = await import("@/routes/api/health");
    const handlers = Route.options.server?.handlers as unknown as { GET: () => Promise<Response> };
    const ok = await handlers.GET();
    expect([ok.status, await ok.json()]).toEqual([200, { status: "ok", db: "ok" }]);
    const { closeSql } = await import("./pg-client.server");
    await closeSql();
    vi.stubEnv("DATABASE_URL", "postgres://postgres@127.0.0.1:1/none");
    const down = await handlers.GET();
    expect([down.status, await down.json()]).toEqual([503, { status: "error", db: "error" }]);
    await closeSql();
    vi.stubEnv("DATABASE_URL", url ?? "");
  });
});
