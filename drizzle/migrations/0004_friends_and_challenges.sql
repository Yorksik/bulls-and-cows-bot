ALTER TABLE public.duels
  ADD COLUMN IF NOT EXISTS invited_id uuid REFERENCES public.players(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS winner_id uuid REFERENCES public.players(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS finished_at timestamptz;
CREATE INDEX IF NOT EXISTS duels_invited_id_idx ON public.duels (invited_id, created_at DESC);
CREATE INDEX IF NOT EXISTS duels_winner_id_idx ON public.duels (winner_id);

CREATE TABLE IF NOT EXISTS public.friendships (
  low_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  high_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (low_id, high_id),
  CHECK (low_id < high_id)
);
CREATE INDEX IF NOT EXISTS friendships_high_id_idx ON public.friendships (high_id);
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.friendships IS 'Pairs of players who are friends; accessed only by verified server functions.';
