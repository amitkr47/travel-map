-- UPGRADE SCRIPT (safe to run more than once).
-- It ONLY ADDS new columns, tables and rules. It never deletes or changes your existing places, photos or videos.
-- Run once: Supabase > SQL Editor > New snippet > paste everything > Run.

-- 1) New columns
alter table profiles add column if not exists title text;
alter table places   add column if not exists is_private boolean not null default false;
alter table media    add column if not exists is_private boolean not null default false;
alter table media    add column if not exists size_bytes bigint;

-- 2) Work out the size of photos you already uploaded (for the storage meter)
update media m
   set size_bytes = (o.metadata->>'size')::bigint
  from storage.objects o
 where o.bucket_id = 'memories' and o.name = m.path and m.size_bytes is null;
update media set size_bytes = 0 where size_bytes is null and kind = 'video';

-- 3) Your front-page title (you can change it later on the website with the pencil icon)
update profiles set title = 'Amit travel diary' where username = 'amitkr47.kumar' and title is null;

-- 4) Link buttons table
create table if not exists links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  label text not null,
  url text not null,
  sort int not null default 0,
  created_at timestamptz default now()
);
alter table links enable row level security;
drop policy if exists "view links" on links;
create policy "view links" on links for select using (true);
drop policy if exists "own links" on links;
create policy "own links" on links for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5) Privacy: visitors never receive private places or private photos/videos
drop policy if exists "view places" on places;
create policy "view places" on places for select using (not is_private or auth.uid() = user_id);
drop policy if exists "view media" on media;
create policy "view media" on media for select using (
  auth.uid() = user_id
  or (not is_private and exists (select 1 from places p where p.id = media.place_id))  -- hidden if the place is private
);

-- 6) Owner can edit their own title
drop policy if exists "update own profile" on profiles;
create policy "update own profile" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- 7) Storage meter: total photo bytes used by the whole project
create or replace function project_storage_used() returns bigint
  language sql security definer set search_path = public as
  $$ select coalesce(sum(size_bytes), 0)::bigint from media $$;
revoke all on function project_storage_used() from public;
grant execute on function project_storage_used() to authenticated;

-- 8) Permissions for the new things
grant select on links to anon, authenticated;
grant insert, update, delete on links to authenticated;
grant update on profiles to authenticated;

-- 9) Check: should list your profile with the new title
select username, title from profiles;
