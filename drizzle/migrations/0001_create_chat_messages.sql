CREATE TABLE public.chat_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  low_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  high_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('text','phrase','sticker','event')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_messages_pair_idx ON public.chat_messages (low_id, high_id, id DESC);
CREATE INDEX chat_messages_high_id_idx ON public.chat_messages (high_id);
CREATE INDEX chat_messages_duel_id_idx ON public.chat_messages (duel_id);
CREATE INDEX chat_messages_sender_idx ON public.chat_messages (sender_id, created_at DESC);
CREATE UNIQUE INDEX chat_messages_event_once_idx ON public.chat_messages (duel_id, sender_id, body) WHERE kind = 'event';
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;