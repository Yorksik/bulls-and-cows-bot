import { createFileRoute } from "@tanstack/react-router";
import { telegramUpdateSchema, botCommand, botReply, duelInvite, friendInvite } from "@/lib/telegram-bot";

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const { verifyWebhook, verifyWebhookSecret, telegramCall } = await import("@/lib/telegram-bot.server");
    const { isSelfHosted } = await import("@/lib/app-mode.server");
    const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
    if (isSelfHosted()) {
      // A self-hosted server accepts only its own secret; without one every call is refused.
      if (!verifyWebhookSecret(secret, process.env["TELEGRAM_WEBHOOK_SECRET"])) return new Response("Unauthorized", { status: 401 });
    } else {
      const key = process.env["TELEGRAM_API_KEY"];
      if (!key) return new Response("Not configured", { status: 503 });
      if (!verifyWebhook(secret, key)) return new Response("Unauthorized", { status: 401 });
    }
    const parsed = telegramUpdateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response("Invalid update", { status: 400 });
    const { update_id, message } = parsed.data;
    if (!message || message.chat.type !== "private") return Response.json({ ok: true, ignored: true });
    const gameUrl = process.env["TELEGRAM_GAME_URL"];
    if (!gameUrl || !gameUrl.startsWith("https://")) return new Response("Game URL not configured", { status: 503 });
    const { deliveryStore } = await import("@/lib/telegram-deliveries.server");
    const store = await deliveryStore();
    const command = botCommand(message.text);
    const invite = duelInvite(message.text);
    const friend = friendInvite(message.text);
    const base = gameUrl.replace(/\/+$/, "");
    const url = invite ? `${base}/duel/${invite}` : friend ? `${base}/friends?invite=${friend}` : gameUrl;
    const claim = await store.claim(update_id, message.chat.id, command);
    if (claim === "error") return new Response("Storage unavailable", { status: 503 });
    if (claim === "delivered") return Response.json({ ok: true });
    try {
      await telegramCall("sendMessage", {
        chat_id: message.chat.id,
        text: botReply(command, invite !== null, friend !== null),
        reply_markup: { inline_keyboard: [[{ text: "Играть", web_app: { url } }]] },
      });
      if (!(await store.delivered(update_id))) return new Response("Storage unavailable", { status: 503 });
      return Response.json({ ok: true });
    } catch (error) {
      console.error(error);
      return new Response("Delivery failed", { status: 502 });
    }
  } } },
});
