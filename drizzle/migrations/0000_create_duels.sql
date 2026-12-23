CREATE TABLE public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL UNIQUE,
  name text NOT NULL,
  username text,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.players TO service_role;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.duels (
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
CREATE INDEX duels_host_id_idx ON public.duels (host_id, created_at DESC);
CREATE INDEX duels_guest_id_idx ON public.duels (guest_id, created_at DESC);
GRANT ALL ON public.duels TO service_role;
ALTER TABLE public.duels ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.duel_moves (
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
CREATE INDEX duel_moves_player_id_idx ON public.duel_moves (player_id);
GRANT ALL ON public.duel_moves TO service_role;
ALTER TABLE public.duel_moves ENABLE ROW LEVEL SECURITY;