CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL UNIQUE,
  name text NOT NULL,
  username text,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.players TO service_role;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.duels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  host_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  guest_id uuid REFERENCES public.players(id) ON DELETE CASCADE,
  host_secret text,
  guest_secret text,
  host_result text CHECK (host_result IN ('won','gave_up')),
  guest_result text CHECK (guest_result IN ('won','gave_up')),
  rematch_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS duels_host_id_idx ON public.duels (host_id, created_at DESC);
CREATE INDEX IF NOT EXISTS duels_guest_id_idx ON public.duels (guest_id, created_at DESC);
GRANT ALL ON public.duels TO service_role;
ALTER TABLE public.duels ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.duel_moves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  n integer NOT NULL,
  digits text NOT NULL,
  bulls integer NOT NULL,
  cows integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (duel_id, player_id, n)
);
CREATE INDEX IF NOT EXISTS duel_moves_player_id_idx ON public.duel_moves (player_id);
GRANT ALL ON public.duel_moves TO service_role;
ALTER TABLE public.duel_moves ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  low_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  high_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('text','phrase','sticker','event')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_messages_pair_idx ON public.chat_messages (low_id, high_id, id DESC);
CREATE INDEX IF NOT EXISTS chat_messages_high_id_idx ON public.chat_messages (high_id);
CREATE INDEX IF NOT EXISTS chat_messages_duel_id_idx ON public.chat_messages (duel_id);
CREATE INDEX IF NOT EXISTS chat_messages_sender_idx ON public.chat_messages (sender_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS chat_messages_event_once_idx ON public.chat_messages (duel_id, sender_id, body) WHERE kind = 'event';
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.players IS 'Telegram game players; accessed only by verified server functions.';
COMMENT ON TABLE public.duels IS 'Private Telegram duels; accessed only by verified server functions.';
COMMENT ON TABLE public.duel_moves IS 'Private duel guesses; accessed only by verified server functions.';
COMMENT ON TABLE public.chat_messages IS 'Private conversations between duel opponents; accessed only by verified server functions.';