import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CHAT_BURST, CHAT_WINDOW_MS, chatBody, type ChatKind, type ChatState } from "./chat";
import { DuelError, identify } from "./duel.server";

const EMPTY: ChatState = { code: null, opponent: null, messages: [] };

// The chat belongs to the player's latest duel that has an opponent, and keeps the
// whole conversation of that pair, so it survives rematches with the same friend.
async function thread(auth: string) {
  const user = await identify(auth);
  const me = await supabaseAdmin.from("players").select("id").eq("telegram_id", user.id).maybeSingle();
  if (me.error) throw me.error;
  if (!me.data) return null;
  const id = me.data.id;
  const { data: duel, error } = await supabaseAdmin
    .from("duels")
    .select("id, code, host_id, guest_id, host:players!duels_host_id_fkey(name, photo_url), guest:players!duels_guest_id_fkey(name, photo_url)")
    .or(`host_id.eq.${id},guest_id.eq.${id}`)
    .not("guest_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!duel || !duel.guest_id || !duel.guest) return null;
  const host = duel.host_id === id;
  const otherId = host ? duel.guest_id : duel.host_id;
  const other = host ? duel.guest : duel.host;
  const [low, high] = id < otherId ? [id, otherId] : [otherId, id];
  return { id, duelId: duel.id, code: duel.code, low, high, opponent: { name: other.name, photo: other.photo_url } };
}
type Thread = NonNullable<Awaited<ReturnType<typeof thread>>>;

async function view(t: Thread): Promise<ChatState> {
  const { data, error } = await supabaseAdmin
    .from("chat_messages")
    .select("id, sender_id, kind, body, created_at")
    .eq("low_id", t.low)
    .eq("high_id", t.high)
    .order("id", { ascending: false })
    .limit(200);
  if (error) throw error;
  const messages = data.reverse().map((m) => ({ id: m.id, mine: m.sender_id === t.id, kind: m.kind as ChatKind, body: m.body, at: m.created_at }));
  return { code: t.code, opponent: t.opponent, messages };
}

export async function getChat(auth: string): Promise<ChatState> {
  const t = await thread(auth);
  return t ? view(t) : EMPTY;
}

export async function sendChat(auth: string, kind: string, body: string): Promise<ChatState> {
  const t = await thread(auth);
  const clean = chatBody(kind, body);
  if (!t || clean === null) throw new DuelError("closed");
  const since = new Date(Date.now() - CHAT_WINDOW_MS).toISOString();
  const recent = await supabaseAdmin.from("chat_messages").select("id", { count: "exact", head: true }).eq("sender_id", t.id).neq("kind", "event").gte("created_at", since);
  if (recent.error) throw recent.error;
  if ((recent.count ?? 0) >= CHAT_BURST) throw new DuelError("slow");
  const { error } = await supabaseAdmin.from("chat_messages").insert({ low_id: t.low, high_id: t.high, duel_id: t.duelId, sender_id: t.id, kind, body: clean });
  if (error) throw error;
  return view(t);
}
