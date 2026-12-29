import type { SupabaseClient } from "@supabase/supabase-js";
import { isSelfHosted, isTelegramConfigured } from "./app-mode.server";
import { duelDb, type DuelDb } from "./duel-tables.server";
import { befriend, botInfo, DuelError, identify, insertDuel, playerId } from "./duel.server";
import { ACTIVE_DUEL_MS, challengeOpen, invitePlayerId, inviteToken, sortFriends, type Friend, type FriendsState } from "./friends";
import { telegramCall } from "./telegram-bot.server";

const pair = (a: string, b: string) => (a < b ? { low_id: a, high_id: b } : { low_id: b, high_id: a });

async function isFriend(me: string, other: string) {
  const { low_id, high_id } = pair(me, other);
  const { data, error } = await duelDb().from("friendships").select("low_id").eq("low_id", low_id).eq("high_id", high_id).maybeSingle();
  if (error) throw error;
  return data !== null;
}

type Row = { code: string; host_id: string; guest_id: string | null; invited_id: string | null; winner_id: string | null; finished_at: string | null; created_at: string };

// What a duel means for the friends list right now, seen by `me`.
function duelState(d: Row, me: string, now: number): Friend["state"] {
  if (!d.guest_id) return d.invited_id && challengeOpen(d.created_at, now) ? (d.host_id === me ? "calling" : "called") : "idle";
  return !d.finished_at && now - Date.parse(d.created_at) < ACTIVE_DUEL_MS ? "playing" : "idle";
}

export async function getFriends(auth: string): Promise<FriendsState> {
  const me = await playerId(await identify(auth));
  const links = await duelDb().from("friendships").select("low_id, high_id").or(`low_id.eq.${me},high_id.eq.${me}`);
  if (links.error) throw links.error;
  const ids = links.data.map((l) => (l.low_id === me ? l.high_id : l.low_id));
  const info = await botInfo();
  const token = inviteToken(me);
  const inviteUrl = info ? `https://t.me/${info.username}?start=f_${token}` : null;
  if (!ids.length) return { inviteUrl, token, friends: [] };
  const [players, duels] = await Promise.all([
    duelDb().from("players").select("id, name, photo_url").in("id", ids),
    // The score counts the latest thousand duels of this player.
    duelDb().from("duels").select("code, host_id, guest_id, invited_id, winner_id, finished_at, created_at")
      .or(`host_id.eq.${me},guest_id.eq.${me},invited_id.eq.${me}`).order("created_at", { ascending: false }).limit(1000),
  ]);
  if (players.error) throw players.error;
  if (duels.error) throw duels.error;
  const now = Date.now();
  const friends = players.data.map((p): Friend => {
    const friend: Friend = { id: p.id, name: p.name, photo: p.photo_url, wins: 0, losses: 0, state: "idle", code: null };
    for (const d of duels.data) {
      if (d.host_id !== p.id && d.guest_id !== p.id && d.invited_id !== p.id) continue;
      if (d.finished_at && d.winner_id === me) friend.wins++;
      if (d.finished_at && d.winner_id === p.id) friend.losses++;
      const state = duelState(d, me, now);
      if (friend.state === "idle" && state !== "idle") {
        friend.state = state;
        friend.code = d.code;
      }
    }
    return friend;
  });
  return { inviteUrl, token, friends: sortFriends(friends) };
}

// Opening an invitation link makes both players friends at once, without a request to approve.
export async function addFriend(auth: string, token: string) {
  const me = await playerId(await identify(auth));
  const other = invitePlayerId(token);
  if (!other) throw new DuelError("not_found");
  if (other === me) return { added: false };
  const { data, error } = await duelDb().from("players").select("id").eq("id", other).maybeSingle();
  if (error) throw error;
  if (!data) throw new DuelError("not_found");
  await befriend(me, other);
  return { added: true };
}

async function between(me: string, friend: string) {
  const { data, error } = await duelDb().from("duels").select("id, code, host_id, guest_id, invited_id, winner_id, finished_at, created_at")
    .or(`and(host_id.eq.${me},invited_id.eq.${friend}),and(host_id.eq.${friend},invited_id.eq.${me}),and(host_id.eq.${me},guest_id.eq.${friend}),and(host_id.eq.${friend},guest_id.eq.${me})`)
    .order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return data;
}

// The bot tells the friend about the call; the call itself never depends on it.
async function notify(telegramId: number, text: string, path: string) {
  const gameUrl = process.env["TELEGRAM_GAME_URL"];
  if (telegramId <= 0 || !gameUrl?.startsWith("https://") || !isTelegramConfigured()) return;
  try {
    await telegramCall("sendMessage", { chat_id: telegramId, text, reply_markup: { inline_keyboard: [[{ text: "Играть", web_app: { url: gameUrl.replace(/\/+$/, "") + path } }]] } });
  } catch (error) {
    console.error(error);
  }
}

// One button for every case: join the friend's call, return to a running game or an own call, or send a new call.
export async function challengeFriend(auth: string, friendId: string) {
  const user = await identify(auth);
  const me = await playerId(user);
  if (!(await isFriend(me, friendId))) throw new DuelError("not_friend");
  const now = Date.now();
  for (const d of await between(me, friendId)) {
    const state = duelState(d, me, now);
    if (state === "idle") continue;
    if (state === "called") {
      const { error } = await duelDb().from("duels").update({ guest_id: me }).eq("id", d.id).is("guest_id", null);
      if (error) throw error;
    }
    return { code: d.code };
  }
  // Calls that burned out unanswered are cleared so a new one can be sent.
  const stale = await duelDb().from("duels").delete().eq("host_id", me).eq("invited_id", friendId).is("guest_id", null);
  if (stale.error) throw stale.error;
  const code = await insertDuel(me, null, friendId);
  const friend = await duelDb().from("players").select("telegram_id").eq("id", friendId).single();
  if (friend.error) throw friend.error;
  await notify(friend.data.telegram_id, `${user.first_name ?? "Друг"} зовёт сыграть в «Быки и Коровы»! Вызов действует 10 минут.`, `/duel/${code}`);
  return { code };
}

// The caller cancels or the called friend refuses: an unanswered call disappears for both.
export async function declineChallenge(auth: string, code: string) {
  const me = await playerId(await identify(auth));
  const { data, error } = await duelDb().from("duels").select("id, host_id, guest_id, invited_id").eq("code", code).maybeSingle();
  if (error) throw error;
  if (!data) return { ok: true };
  if (data.guest_id || !data.invited_id || (data.host_id !== me && data.invited_id !== me)) throw new DuelError("closed");
  const gone = await duelDb().from("duels").delete().eq("id", data.id).is("guest_id", null);
  if (gone.error) throw gone.error;
  return { ok: true };
}

export async function removeFriend(auth: string, friendId: string) {
  const me = await playerId(await identify(auth));
  const { low_id, high_id } = pair(me, friendId);
  const { error } = await duelDb().from("friendships").delete().eq("low_id", low_id).eq("high_id", high_id);
  if (error) throw error;
  const calls = await duelDb().from("duels").delete().is("guest_id", null).or(`and(host_id.eq.${me},invited_id.eq.${friendId}),and(host_id.eq.${friendId},invited_id.eq.${me})`);
  if (calls.error) throw calls.error;
  return { ok: true };
}

// Private head-to-head aggregates; never send secrets or move digits to statistics.
export async function getFriendStatistics(auth: string, friendId: string) {
  const me = await playerId(await identify(auth));
  if (!(await isFriend(me, friendId))) throw new DuelError("not_friend");
  const { friendStatisticsSchema } = await import("./friend-statistics");
  const [stats, player] = await Promise.all([
    // The generated database types do not list this function yet, so it is described in duel-tables.server.ts.
    isSelfHosted()
      ? import("./pg-client.server").then((pg) => pg.friendStatistics(me, friendId))
      : import("@/integrations/supabase/client.server").then(({ supabaseAdmin }) => (supabaseAdmin as unknown as SupabaseClient<DuelDb>).rpc("friend_statistics", { me, friend: friendId })),
    duelDb().from("players").select("name").eq("id", friendId).single(),
  ]);
  if (stats.error) throw stats.error;
  if (player.error) throw player.error;
  return { ...friendStatisticsSchema.parse(stats.data), name: player.data.name };
}
