-- Fictional players -1…-4 and their friendships, for a test server only.
-- Applied by scripts/migrate.mjs when SEED_TEST_DATA=true; safe to run again.
INSERT INTO public.players (id, telegram_id, name) VALUES
  ('00000000-0000-4000-8000-000000000001', -1, 'Тестовый игрок'),
  ('00000000-0000-4000-8000-000000000002', -2, 'Анна'),
  ('00000000-0000-4000-8000-000000000003', -3, 'Максим'),
  ('00000000-0000-4000-8000-000000000004', -4, 'Саша')
ON CONFLICT DO NOTHING;

INSERT INTO public.friendships (low_id, high_id)
SELECT a.id, b.id
FROM public.players a
JOIN public.players b ON a.id < b.id
WHERE a.telegram_id BETWEEN -4 AND -1 AND b.telegram_id BETWEEN -4 AND -1
ON CONFLICT DO NOTHING;
