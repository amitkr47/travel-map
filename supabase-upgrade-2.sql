-- UPGRADE 2: Collections (Sketches, Animals, Pictures...).
-- Run AFTER supabase-upgrade.sql. Safe to run more than once.
-- It ONLY ADDS. Your existing places, photos, videos and the old "links" table are left exactly as they are.

-- 1) Collections table
create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  sort int not null default 0,
  is_private boolean not null default false,
  created_at timestamptz default now()
);
alter table collections enable row level security;
drop policy if exists "view collections" on collections;
create policy "view collections" on collections for select using (not is_private or auth.uid() = user_id);
drop policy if exists "own collections" on collections;
create policy "own collections" on collections for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) A photo/video can now belong to a place OR to a collection
alter table media alter column place_id drop not null;
alter table media add column if not exists collection_id uuid references collections(id) on delete cascade;
alter table media drop constraint if exists media_has_parent;
alter table media add constraint media_has_parent check (place_id is not null or collection_id is not null);

-- 3) Privacy: visitors never receive private items, or items inside a private place/collection
drop policy if exists "view media" on media;
create policy "view media" on media for select using (
  auth.uid() = user_id
  or (not is_private and (
        exists (select 1 from places p where p.id = media.place_id)
     or exists (select 1 from collections c where c.id = media.collection_id)))
);

-- 4) Permissions
grant select on collections to anon, authenticated;
grant insert, update, delete on collections to authenticated;

-- 5) Check: shows your collections (empty at first)
select name, is_private from collections;
