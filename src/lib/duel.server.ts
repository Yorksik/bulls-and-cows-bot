import { isTelegramConfigured } from "./app-mode.server";
import { duelDb } from "./duel-tables.server";
import { chatMessages } from "./chat-table.server";
import { duelOutcome, makeDuelCode, type DuelMove, type DuelResult, type DuelState } from "./duel";
import { CHALLENGE_TTL_MS, challengeOpen } from "./friends";
import { score } from "./game";
import { verifyInitData, type TelegramUser } from "./telegram-auth.server";
import { telegramCall } from "./telegram-bot.server";
import { testPlayer } from "./test-players";

// Expected, user-facing failures; everything else is logged and reported as "failed".
export class DuelError extends Error {}

export async function safe<T>(run: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof DuelError) return { error: error.message };
    console.error(error);
    return { error: "failed" };
  }
}

let bot: { id: string; username: string } | null = null;
export async function botInfo() {
  if (bot) return bot;
  const id = process.env["TELEGRAM_BOT_ID"] ?? process.env["TELEGRAM_BOT_TOKEN"]?.split(":")[0];
  const username = process.env["TELEGRAM_BOT_USERNAME"];
  if (id && username) return (bot = { id, username });
  if (!isTelegramConfigured()) return null;
  try {
    const me = (await telegramCall("getMe", {})) as unknown as { result?: { id: number; username: string } };
    if (me.result) bot = { id: String(me.result.id), username: me.result.username };
  } catch (error) {
    console.error(error);
  }
  return bot;
}

export async function identify(auth: string): Promise<TelegramUser> {
  // Fixed fictional identities exist only on the development server.
  const test = auth.startsWith("dev:") ? testPlayer(auth.slice(4)) : undefined;
  if (import.meta.env.DEV && test) {
    return { id: -Number(test.id), first_name: test.name };
  }
  const botToken = process.env["TELEGRAM_BOT_TOKEN"];
  const botId = botToken ? undefined : (await botInfo())?.id;
  const user = await verifyInitData(auth, botToken ? { botToken } : botId ? { botId } : {});
  if (!user) throw new DuelError("auth");
  return user;
}

export async function playerId(user: TelegramUser) {
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "Игрок";
  const { data, error } = await duelDb()
    .from("players")
    .upsert({ telegram_id: user.id, name: name.slice(0, 64), username: user.username ?? null, photo_url: user.photo_url ?? null }, { onConflict: "telegram_id" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

const DUEL =
  "id, code, host_id, guest_id, host_secret, guest_secret, host_result, guest_result, rematch_code, invited_id, finished_at, created_at, invited:players!duels_invited_id_fkey(name), host:players!duels_host_id_fkey(telegram_id, name, photo_url), guest:players!duels_guest_id_fkey(telegram_id, name, photo_url)";

async function load(code: string) {
  const { data, error } = await duelDb().from("duels").select(DUEL).eq("code", code).maybeSingle();
  if (error) throw error;
  if (!data) throw new DuelError("not_found");
  return data;
}
type Duel = Awaited<ReturnType<typeof load>>;
type Role = "host" | "guest";

function roleOf(duel: Duel, user: TelegramUser): Role {
  if (duel.host.telegram_id === user.id) return "host";
  if (duel.guest?.telegram_id === user.id) return "guest";
  throw new DuelError("not_member");
}

// Builds what one player may see: the opponent's number stays on the server until the duel is decided.
async function view(duel: Duel, role: Role): Promise<DuelState> {
  const { data, error } = await duelDb().from("duel_moves").select("player_id, digits, bulls, cows").eq("duel_id", duel.id).order("n");
  if (error) throw error;
  const host = role === "host";
  const myId = host ? duel.host_id : duel.guest_id;
  const strip = (m: (typeof data)[number]): DuelMove => ({ digits: m.digits, bulls: m.bulls, cows: m.cows });
  const myMoves = data.filter((m) => m.player_id === myId).map(strip);
  const opponentMoves = data.filter((m) => m.player_id !== myId).map(strip);
  const myResult = (host ? duel.host_result : duel.guest_result) as DuelResult | null;
  const opponentResult = (host ? duel.guest_result : duel.host_result) as DuelResult | null;
  const opponentSecret = host ? duel.guest_secret : duel.host_secret;
  const other = host ? duel.guest : duel.host;
  const raw = duelOutcome({ moves: myMoves.length, result: myResult }, { moves: opponentMoves.length, result: opponentResult });
  const outcome = raw === "a" ? "win" : raw === "b" ? "loss" : raw;
  const info = other ? null : await botInfo();
  return {
    code: duel.code,
    mySecret: host ? duel.host_secret : duel.guest_secret,
    opponent: other ? { name: other.name, photo: other.photo_url } : null,
    opponentReady: opponentSecret !== null,
    myMoves,
    opponentMoves,
    myResult,
    opponentResult,
    outcome,
    opponentSecret: outcome ? opponentSecret : null,
    rematchCode: duel.rematch_code,
    inviteUrl: info ? `https://t.me/${info.username}?start=d_${duel.code}` : null,
    challenge: !other && duel.invited ? { name: duel.invited.name, expiresAt: new Date(Date.parse(duel.created_at) + CHALLENGE_TTL_MS).toISOString() } : null,
  };
}

// Game events shown in the duel chat; a failure here must never break the game itself.
async function note(duel: Duel, senderId: string | null, body: string) {
  if (!duel.guest_id || !senderId) return;
  const [low, high] = duel.host_id < duel.guest_id ? [duel.host_id, duel.guest_id] : [duel.guest_id, duel.host_id];
  const { error } = await chatMessages().insert({ low_id: low, high_id: high, duel_id: duel.id, sender_id: senderId, kind: "event", body });
  if (error && error.code !== "23505") console.error(error);
}

async function current(user: TelegramUser, code: string) {
  const duel = await load(code);
  return view(duel, roleOf(duel, user));
}

// Records the winner once the duel is decided, so the friends list can show the score.
async function settle(user: TelegramUser, code: string) {
  const duel = await load(code);
  const role = roleOf(duel, user);
  const state = await view(duel, role);
  if (state.outcome && !duel.finished_at) {
    const winner = state.outcome === "draw" ? null : (state.outcome === "win") === (role === "host") ? duel.host_id : duel.guest_id;
    const { error } = await duelDb().from("duels").update({ winner_id: winner, finished_at: new Date().toISOString() }).eq("id", duel.id).is("finished_at", null);
    if (error) console.error(error);
  }
  return state;
}

export async function befriend(a: string, b: string) {
  if (a === b) return;
  const [low_id, high_id] = a < b ? [a, b] : [b, a];
  const { error } = await duelDb().from("friendships").upsert({ low_id, high_id }, { onConflict: "low_id,high_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function insertDuel(hostId: string, guestId: string | null, invitedId: string | null = null) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = makeDuelCode(crypto.getRandomValues(new Uint8Array(6)));
    const { error } = await duelDb().from("duels").insert({ code, host_id: hostId, guest_id: guestId, invited_id: invitedId });
    if (!error) return code;
    if (error.code !== "23505") throw error;
  }
  throw new DuelError("failed");
}

export async function createDuel(auth: string) {
  return { code: await insertDuel(await playerId(await identify(auth)), null) };
}

export async function joinDuel(auth: string, code: string) {
  const user = await identify(auth);
  const id = await playerId(user);
  let duel = await load(code);
  if (duel.host_id !== id && duel.guest_id !== id) {
    if (duel.guest_id || (duel.invited_id && duel.invited_id !== id)) throw new DuelError("full");
    if (duel.invited_id && !challengeOpen(duel.created_at, Date.now())) throw new DuelError("expired");
    const { error } = await duelDb().from("duels").update({ guest_id: id }).eq("id", duel.id).is("guest_id", null);
    if (error) throw error;
    duel = await load(code);
    if (duel.guest_id !== id) throw new DuelError("full");
    // Playing together makes two players friends; the game goes on even if that fails.
    await befriend(duel.host_id, id).catch((e: unknown) => console.error(e));
  }
  return { code };
}

export async function getDuel(auth: string, code: string) {
  return current(await identify(auth), code);
}

export async function setDuelSecret(auth: string, code: string, secret: string) {
  const user = await identify(auth);
  const duel = await load(code);
  const role = roleOf(duel, user);
  // A number can be chosen once; the null filter keeps a second request from replacing it.
  const query = duelDb().from("duels").update(role === "host" ? { host_secret: secret } : { guest_secret: secret }).eq("id", duel.id);
  const { error } = await query.is(role === "host" ? "host_secret" : "guest_secret", null);
  if (error) throw error;
  const after = await load(code);
  if (after.host_secret && after.guest_secret) await note(after, after.host_id, "start");
  return view(after, role);
}

export async function guessDuel(auth: string, code: string, digits: string) {
  const user = await identify(auth);
  const duel = await load(code);
  const role = roleOf(duel, user);
  const state = await view(duel, role);
  const target = role === "host" ? duel.guest_secret : duel.host_secret;
  const me = role === "host" ? duel.host_id : duel.guest_id;
  if (!target || !me || !state.mySecret || state.myResult || state.outcome) throw new DuelError("closed");
  const result = score(target, digits);
  const { error } = await duelDb().from("duel_moves").insert({ duel_id: duel.id, player_id: me, n: state.myMoves.length + 1, digits, ...result });
  if (error && error.code !== "23505") throw error;
  if (!error && result.bulls === 4) {
    const won = await duelDb().from("duels").update(role === "host" ? { host_result: "won" } : { guest_result: "won" }).eq("id", duel.id);
    if (won.error) throw won.error;
    await note(duel, me, `won:${state.myMoves.length + 1}`);
  }
  return settle(user, code);
}

export async function giveUpDuel(auth: string, code: string) {
  const user = await identify(auth);
  const duel = await load(code);
  const role = roleOf(duel, user);
  const state = await view(duel, role);
  if (!state.opponent || state.myResult || state.outcome) throw new DuelError("closed");
  const { error } = await duelDb().from("duels").update(role === "host" ? { host_result: "gave_up" } : { guest_result: "gave_up" }).eq("id", duel.id);
  if (error) throw error;
  await note(duel, role === "host" ? duel.host_id : duel.guest_id, "gave_up");
  return settle(user, code);
}

export async function rematchDuel(auth: string, code: string) {
  const user = await identify(auth);
  const duel = await load(code);
  const role = roleOf(duel, user);
  const state = await view(duel, role);
  if (!state.outcome || !duel.guest_id) throw new DuelError("closed");
  if (duel.rematch_code) return { code: duel.rematch_code };
  const next = await insertDuel(role === "host" ? duel.host_id : duel.guest_id, role === "host" ? duel.guest_id : duel.host_id);
  const { data, error } = await duelDb().from("duels").update({ rematch_code: next }).eq("id", duel.id).is("rematch_code", null).select("id");
  if (error) throw error;
  if (data.length) return { code: next };
  // Both players asked at once: keep the first rematch and drop this one.
  await duelDb().from("duels").delete().eq("code", next);
  const again = await load(code);
  if (!again.rematch_code) throw new DuelError("failed");
  return { code: again.rematch_code };
}
