-- upsert(onConflict)는 본문에 담긴 모든 열을 DO UPDATE SET에 넣는다. user_id에 update 권한이 없으면 permission denied가 난다.
-- 다른 사용자로 바꾸는 갱신은 update 정책의 with check((select auth.uid()) = user_id)가 막는다.
grant update (user_id) on public.saved_articles to authenticated;
