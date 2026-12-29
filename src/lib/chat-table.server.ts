import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isSelfHosted } from "./app-mode.server";
import { pgDb } from "./pg-client.server";

// The chat table is described here because the generated database types do not list it yet
// (its migration has not been applied). Once they do, call supabaseAdmin.from("chat_messages") directly.
type ChatRow = {
  id: number;
  low_id: string;
  high_id: string;
  duel_id: string;
  sender_id: string;
  kind: string;
  body: string;
  created_at: string;
};
type ChatDb = {
  public: {
    Tables: {
      chat_messages: {
        Row: ChatRow;
        Insert: Omit<ChatRow, "id" | "created_at"> & { created_at?: string };
        Update: Partial<Omit<ChatRow, "id">>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
  };
};

export const chatMessages = () => ((isSelfHosted() ? pgDb() : supabaseAdmin) as unknown as SupabaseClient<ChatDb>).from("chat_messages");
