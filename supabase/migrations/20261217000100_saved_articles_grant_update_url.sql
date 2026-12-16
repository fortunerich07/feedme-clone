-- 같은 이유로 충돌 열인 url에도 update 권한이 필요하다. 값은 충돌 키와 같아서 실제로는 바뀌지 않는다.
grant update (url) on public.saved_articles to authenticated;
