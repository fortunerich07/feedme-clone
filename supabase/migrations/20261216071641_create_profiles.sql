-- 프로필: Auth 사용자와 1:1, 본인만 읽고 수정할 수 있다.
create table public.profiles (
  id uuid not null references auth.users (id) on delete cascade primary key,
  email text not null,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 로그인한 사용자는 자기 행만 읽고, 표시 이름만 수정할 수 있다.
-- insert/delete 정책은 두지 않는다. 생성은 트리거가, 삭제는 auth.users 삭제 cascade가 맡는다.
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- updated_at은 DB가 갱신한다. created_at은 바뀌지 않는다.
create function public.set_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_profiles_updated_at();

-- 가입 시 프로필을 만든다. 이메일은 이때 한 번만 복사한다.
-- auth 스키마에 접근해야 하므로 security definer가 필요하고, 외부에서 호출하지 못하도록 execute를 회수한다.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_profiles_updated_at() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
