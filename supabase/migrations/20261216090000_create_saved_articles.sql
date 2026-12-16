-- 저장한 글: 사용자가 '저장'을 누른 변환 결과. 저장한 사용자만 읽고 지울 수 있다.
create table public.saved_articles (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null,
  title text not null default '',
  author text not null default '',
  markdown text not null,
  created_at timestamptz not null default now(),
  saved_at timestamptz not null default now(),
  -- 같은 사용자가 같은 URL을 다시 저장하면 이 행을 갱신한다.
  unique (user_id, url)
);

-- 목록은 최근 저장 순으로 읽는다.
create index saved_articles_user_saved_at_idx on public.saved_articles (user_id, saved_at desc);

alter table public.saved_articles enable row level security;

create policy "saved_articles_select_own" on public.saved_articles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_articles_insert_own" on public.saved_articles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_articles_update_own" on public.saved_articles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_articles_delete_own" on public.saved_articles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.saved_articles from anon, authenticated;
grant select, delete on public.saved_articles to authenticated;
grant insert (user_id, url, title, author, markdown, saved_at) on public.saved_articles to authenticated;
grant update (title, author, markdown, saved_at) on public.saved_articles to authenticated;
