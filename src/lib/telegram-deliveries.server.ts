import { isSelfHosted } from "./app-mode.server";

// Private delivery receipts of the bot: one row per Telegram update, so a retried update is answered once.
export type DeliveryStore = {
  claim(updateId: number, chatId: number, command: string): Promise<"new" | "pending" | "delivered" | "error">;
  delivered(updateId: number): Promise<boolean>;
};

async function cloudStore(): Promise<DeliveryStore> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return {
    async claim(update_id, chat_id, command) {
      const { error: insertError } = await supabaseAdmin.from("telegram_bot_deliveries").insert({ update_id, chat_id, command });
      if (!insertError) return "new";
      if (insertError.code !== "23505") return "error";
      const { data, error } = await supabaseAdmin.from("telegram_bot_deliveries").select("delivered_at").eq("update_id", update_id).single();
      if (error) return "error";
      return data.delivered_at ? "delivered" : "pending";
    },
    async delivered(update_id) {
      const { error } = await supabaseAdmin.from("telegram_bot_deliveries").update({ delivered_at: new Date().toISOString() }).eq("update_id", update_id);
      return !error;
    },
  };
}

async function postgresStore(): Promise<DeliveryStore> {
  const pg = await import("./pg-client.server");
  return {
    async claim(updateId, chatId, command) {
      try {
        return await pg.claimDelivery(updateId, chatId, command);
      } catch (error) {
        console.error(error);
        return "error";
      }
    },
    async delivered(updateId) {
      try {
        await pg.markDelivered(updateId);
        return true;
      } catch (error) {
        console.error(error);
        return false;
      }
    },
  };
}

export const deliveryStore = () => (isSelfHosted() ? postgresStore() : cloudStore());
