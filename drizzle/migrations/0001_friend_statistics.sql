CREATE FUNCTION public.friend_statistics(me uuid, friend uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH games AS (
 SELECT d.id,d.code,d.finished_at,d.winner_id,
 CASE WHEN d.host_id=me THEN d.host_result ELSE d.guest_result END AS my_result,
 CASE WHEN d.host_id=friend THEN d.host_result ELSE d.guest_result END AS friend_result,
 (SELECT count(*)::integer FROM public.duel_moves m WHERE m.duel_id=d.id AND m.player_id=me) AS my_moves,
 (SELECT count(*)::integer FROM public.duel_moves m WHERE m.duel_id=d.id AND m.player_id=friend) AS friend_moves
 FROM public.duels d WHERE d.finished_at IS NOT NULL AND ((d.host_id=me AND d.guest_id=friend) OR (d.host_id=friend AND d.guest_id=me))
), mine AS (SELECT my_moves AS moves,count(*) AS n FROM games WHERE winner_id=me AND my_result='won' GROUP BY my_moves), theirs AS (SELECT friend_moves AS moves,count(*) AS n FROM games WHERE winner_id=friend AND friend_result='won' GROUP BY friend_moves)
SELECT jsonb_build_object(
 'total',(SELECT count(*) FROM games), 'draws',(SELECT count(*) FROM games WHERE winner_id IS NULL),
 'me',jsonb_build_object('wins',(SELECT count(*) FROM games WHERE winner_id=me),'gaveUp',(SELECT count(*) FROM games WHERE my_result='gave_up'),'histogram',COALESCE((SELECT jsonb_object_agg(moves,n) FROM mine),'{}'::jsonb),'avg',(SELECT round(avg(my_moves),3) FROM games WHERE winner_id=me AND my_result='won'),'shortest',(SELECT min(my_moves) FROM games WHERE winner_id=me AND my_result='won'),'longest',(SELECT max(my_moves) FROM games WHERE winner_id=me AND my_result='won')),
 'friend',jsonb_build_object('wins',(SELECT count(*) FROM games WHERE winner_id=friend),'gaveUp',(SELECT count(*) FROM games WHERE friend_result='gave_up'),'histogram',COALESCE((SELECT jsonb_object_agg(moves,n) FROM theirs),'{}'::jsonb),'avg',(SELECT round(avg(friend_moves),3) FROM games WHERE winner_id=friend AND friend_result='won'),'shortest',(SELECT min(friend_moves) FROM games WHERE winner_id=friend AND friend_result='won'),'longest',(SELECT max(friend_moves) FROM games WHERE winner_id=friend AND friend_result='won')),
 'recent',COALESCE((SELECT jsonb_agg(jsonb_build_object('code',code,'at',finished_at,'outcome',CASE WHEN winner_id=me THEN 'win' WHEN winner_id=friend THEN 'loss' ELSE 'draw' END,'myMoves',my_moves,'friendMoves',friend_moves,'myResult',my_result,'friendResult',friend_result) ORDER BY finished_at DESC,id DESC) FROM (SELECT * FROM games ORDER BY finished_at DESC,id DESC LIMIT 20) last_games),'[]'::jsonb)
); $$;
REVOKE ALL ON FUNCTION public.friend_statistics(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.friend_statistics(uuid,uuid) TO service_role;