import { createFileRoute } from "@tanstack/react-router";
import { telegramUpdateSchema, botCommand, botReply, duelInvite, friendInvite } from "@/lib/telegram-bot";

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const { verifyWebhook, telegramCall } = await import("@/lib/telegram-bot.server");
    const key = process.env["TELEGRAM_API_KEY"];
    if (!key) return new Response("Not configured", { status: 503 });
    if (!verifyWebhook(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", key)) {
      return new Response("Unauthorized", { status: 401 });
    }
    const parsed = telegramUpdateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response("Invalid update", { status: 400 });
    const { update_id, message } = parsed.data;
    if (!message || message.chat.type !== "private") return Response.json({ ok: true, ignored: true });
    const gameUrl = process.env["TELEGRAM_GAME_URL"];
    if (!gameUrl || !gameUrl.startsWith("https://")) return new Response("Game URL not configured", { status: 503 });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const command = botCommand(message.text);
    const invite = duelInvite(message.text);
    const friend = friendInvite(message.text);
    const base = gameUrl.replace(/\/+$/, "");
    const url = invite ? `${base}/duel/${invite}` : friend ? `${base}/friends?invite=${friend}` : gameUrl;
    const { error: insertError } = await supabaseAdmin.from("telegram_bot_deliveries").insert({ update_id, chat_id: message.chat.id, command });
    if (insertError && insertError.code !== "23505") return new Response("Storage unavailable", { status: 503 });
    if (insertError) {
      const { data, error } = await supabaseAdmin.from("telegram_bot_deliveries").select("delivered_at").eq("update_id", update_id).single();
      if (error) return new Response("Storage unavailable", { status: 503 });
      if (data.delivered_at) return Response.json({ ok: true });
    }
    try {
      await telegramCall("sendMessage", {
        chat_id: message.chat.id,
        text: botReply(command, invite !== null, friend !== null),
        reply_markup: { inline_keyboard: [[{ text: "Играть", web_app: { url } }]] },
      });
      const { error } = await supabaseAdmin.from("telegram_bot_deliveries").update({ delivered_at: new Date().toISOString() }).eq("update_id", update_id);
      if (error) return new Response("Storage unavailable", { status: 503 });
      return Response.json({ ok: true });
    } catch (error) {
      console.error(error);
      return new Response("Delivery failed", { status: 502 });
    }
  } } },
});