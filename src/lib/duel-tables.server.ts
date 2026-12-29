import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isSelfHosted } from "./app-mode.server";
import { pgDb } from "./pg-client.server";

// The duel tables are described here because the generated database types do not list them
// (their migration has not been applied to this database). Once they do, use supabaseAdmin directly.
type PlayerRow = { id: string; telegram_id: number; name: string; username: string | null; photo_url: string | null; created_at: string };
type DuelRow = {
  id: string;
  code: string;
  host_id: string;
  guest_id: string | null;
  host_secret: string | null;
  guest_secret: string | null;
  host_result: string | null;
  guest_result: string | null;
  rematch_code: string | null;
  invited_id: string | null;
  winner_id: string | null;
  finished_at: string | null;
  created_at: string;
};
type FriendshipRow = { low_id: string; high_id: string; created_at: string };
type MoveRow = { id: number; duel_id: string; player_id: string; n: number; digits: string; bulls: number; cows: number; created_at: string };

export type DuelDb = {
  public: {
    Tables: {
      players: {
        Row: PlayerRow;
        Insert: Pick<PlayerRow, "telegram_id" | "name"> & Partial<Omit<PlayerRow, "telegram_id" | "name">>;
        Update: Partial<PlayerRow>;
        Relationships: [];
      };
      duels: {
        Row: DuelRow;
        Insert: Pick<DuelRow, "code" | "host_id"> & Partial<Omit<DuelRow, "code" | "host_id">>;
        Update: Partial<DuelRow>;
        Relationships: [
          { foreignKeyName: "duels_host_id_fkey"; columns: ["host_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "duels_guest_id_fkey"; columns: ["guest_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "duels_invited_id_fkey"; columns: ["invited_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
        ];
      };
      friendships: {
        Row: FriendshipRow;
        Insert: Pick<FriendshipRow, "low_id" | "high_id"> & Partial<Pick<FriendshipRow, "created_at">>;
        Update: Partial<FriendshipRow>;
        Relationships: [];
      };
      duel_moves: {
        Row: MoveRow;
        Insert: Omit<MoveRow, "id" | "created_at"> & Partial<Pick<MoveRow, "id" | "created_at">>;
        Update: Partial<MoveRow>;
        Relationships: [
          { foreignKeyName: "duel_moves_duel_id_fkey"; columns: ["duel_id"]; isOneToOne: false; referencedRelation: "duels"; referencedColumns: ["id"] },
          { foreignKeyName: "duel_moves_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      friend_statistics: { Args: { me: string; friend: string }; Returns: unknown };
    };
  };
};

// Self-hosted servers answer the same calls from PostgreSQL; nothing is connected until the first query.
export const duelDb = () => (isSelfHosted() ? pgDb() : supabaseAdmin) as unknown as SupabaseClient<DuelDb>;
