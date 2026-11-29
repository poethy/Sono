-- Sono community: profiles, published stickers, likes, reports and file storage.
-- Publishing is optional; creating stickers stays fully client-side.

create extension if not exists citext;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) <= 50),
  avatar_url text,
  bio text check (char_length(bio) <= 160),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Creates a profile for every new account, with a username derived from the provider data.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  base text;
  candidate text;
  n int := 0;
begin
  base := lower(regexp_replace(
    coalesce(meta ->> 'user_name', meta ->> 'preferred_username', meta ->> 'name', split_part(new.email, '@', 1), 'user'),
    '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(base) < 3 then base := base || 'user'; end if;
  base := left(base, 16);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := base || n::text;
  end loop;

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    candidate,
    left(coalesce(meta ->> 'full_name', meta ->> 'name', candidate), 50),
    coalesce(meta ->> 'avatar_url', meta ->> 'picture')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- stickers
create table public.stickers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  mp4_path text not null,
  webp_path text not null,
  duration real not null check (duration > 0 and duration <= 10),
  likes_count int not null default 0,
  downloads_count int not null default 0,
  reports_count int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index stickers_recent_idx on public.stickers (created_at desc) where not hidden;
create index stickers_popular_idx on public.stickers (likes_count desc, created_at desc) where not hidden;
create index stickers_owner_idx on public.stickers (owner_id, created_at desc);

-- ---------------------------------------------------------------- likes
create table public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  sticker_id uuid not null references public.stickers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, sticker_id)
);
create index likes_sticker_idx on public.likes (sticker_id);

create function public.sync_likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.stickers set likes_count = likes_count + 1 where id = new.sticker_id;
  else
    update public.stickers set likes_count = greatest(likes_count - 1, 0) where id = old.sticker_id;
  end if;
  return null;
end;
$$;

create trigger likes_count_trigger
  after insert or delete on public.likes
  for each row execute function public.sync_likes_count();

-- ---------------------------------------------------------------- reports
create table public.reports (
  user_id uuid not null references public.profiles (id) on delete cascade,
  sticker_id uuid not null references public.stickers (id) on delete cascade,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (user_id, sticker_id)
);
create index reports_sticker_idx on public.reports (sticker_id);

-- Three reports hide a sticker until an admin reviews it.
create function public.handle_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.stickers
    set reports_count = reports_count + 1,
        hidden = hidden or reports_count + 1 >= 3
    where id = new.sticker_id;
  return null;
end;
$$;

create trigger reports_trigger
  after insert on public.reports
  for each row execute function public.handle_report();

-- ---------------------------------------------------------------- helpers
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Anyone (also signed out) can count a download.
create function public.count_download(sticker uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.stickers set downloads_count = downloads_count + 1 where id = sticker and not hidden;
$$;

-- Only the counters and `hidden` are protected: owners may edit their title, admins may (un)hide.
create function public.guard_sticker_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- current_user (not the role GUC) so the security-definer counter triggers still pass.
  if current_user = 'authenticated' and not public.is_admin() then
    new.owner_id := old.owner_id;
    new.mp4_path := old.mp4_path;
    new.webp_path := old.webp_path;
    new.likes_count := old.likes_count;
    new.downloads_count := old.downloads_count;
    new.reports_count := old.reports_count;
    new.hidden := old.hidden;
  end if;
  return new;
end;
$$;

create trigger stickers_guard
  before update on public.stickers
  for each row execute function public.guard_sticker_update();

-- Profiles: is_admin can't be self-granted.
create function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- current_user (not the role GUC) so the security-definer counter triggers still pass.
  if current_user = 'authenticated' and not public.is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end;
$$;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.guard_profile_update();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_likes_count() from public, anon, authenticated;
revoke execute on function public.handle_report() from public, anon, authenticated;
grant execute on function public.count_download(uuid) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.stickers enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;

create policy "profiles are public" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "visible stickers" on public.stickers for select
  using (not hidden or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "publish own stickers" on public.stickers for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "edit own stickers or moderate" on public.stickers for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "delete own stickers or moderate" on public.stickers for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

create policy "likes are public" on public.likes for select using (true);
create policy "like as yourself" on public.likes for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "unlike your own" on public.likes for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "see own reports or moderate" on public.reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "report as yourself" on public.reports for insert to authenticated
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stickers', 'stickers', true, 2097152, array['video/mp4', 'image/webp'])
on conflict (id) do nothing;

create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'stickers' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own files or moderate" on storage.objects for delete to authenticated
  using (bucket_id = 'stickers' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
