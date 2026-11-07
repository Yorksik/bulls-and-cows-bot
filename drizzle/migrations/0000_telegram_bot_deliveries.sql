CREATE TABLE public.telegram_bot_deliveries (
 update_id bigint PRIMARY KEY,
 chat_id bigint NOT NULL,
 command text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now(),
 delivered_at timestamptz
);
GRANT ALL ON public.telegram_bot_deliveries TO service_role;
ALTER TABLE public.telegram_bot_deliveries ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.telegram_bot_deliveries IS 'Private bot delivery receipts for retry handling; no player profiles or message content.';