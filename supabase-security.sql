-- SECURITY UPGRADE (v3). Safe to run more than once. Run AFTER supabase.sql, supabase-upgrade.sql, supabase-upgrade-2.sql.
-- It only ADDS protections and new columns. It does not delete or change your places, photos or videos.
-- Run: Supabase > SQL Editor > New snippet > paste everything > Run. At the end it prints two checks (see bottom).

-- 1) A public "home" profile, so your login email is never part of any web address ---------------------------
alter table profiles add column if not exists is_home boolean not null default false;
create unique index if not exists only_one_home on profiles (is_home) where is_home;
update profiles set is_home = true
 where username = 'amitkr47.kumar' and not exists (select 1 from profiles where is_home);
-- New accounts get a random public handle instead of the part of their email before the @
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username) values (new.id, 'user-' || substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  return new;
end $$;
revoke all on function handle_new_user() from public;

-- 2) Nobody can edit anything about their profile except the title (cannot grab the home page or rename) -----
revoke update on profiles from authenticated;
grant update (title) on profiles to authenticated;

-- 3) Sanity limits on what can be stored (applies to NEW rows; old rows are left alone) ----------------------
alter table media add column if not exists bucket text not null default 'memories';
alter table media drop constraint if exists media_value_ok;
alter table media add constraint media_value_ok check (
  (kind = 'video' and url ~ '^[A-Za-z0-9_-]{11}$') or
  (kind = 'photo' and (url ~ '^https://' or url like 'private:%'))
) not valid;
alter table places      drop constraint if exists places_name_len;
alter table places      add constraint places_name_len check (char_length(name) between 1 and 120) not valid;
alter table collections drop constraint if exists collections_name_len;
alter table collections add constraint collections_name_len check (char_length(name) between 1 and 40) not valid;
alter table profiles    drop constraint if exists profiles_title_len;
alter table profiles    add constraint profiles_title_len check (title is null or char_length(title) <= 80) not valid;

-- 4) A photo/video can only be attached to YOUR OWN place or collection ---------------------------------------
drop policy if exists "own media" on media;
create policy "own media" on media for all using (auth.uid() = user_id) with check (
  auth.uid() = user_id
  and (place_id is null or exists (select 1 from places p where p.id = place_id and p.user_id = auth.uid()))
  and (collection_id is null or exists (select 1 from collections c where c.id = collection_id and c.user_id = auth.uid()))
);

-- 5) Real privacy for private photos: a second bucket that is NOT public (files only open with a short-lived key) --
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-memories', 'private-memories', false, 3145728, array['image/jpeg'])
on conflict (id) do nothing;
update storage.buckets set file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'] where id in ('memories', 'private-memories');
drop policy if exists "private read own"   on storage.objects;
drop policy if exists "private upload own" on storage.objects;
drop policy if exists "private delete own" on storage.objects;
create policy "private read own"   on storage.objects for select to authenticated
  using (bucket_id = 'private-memories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "private upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'private-memories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "private delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'private-memories' and (storage.foldername(name))[1] = auth.uid()::text);
-- the public bucket also needs "read own" so you can move a photo between the two buckets
drop policy if exists "public read own" on storage.objects;
create policy "public read own" on storage.objects for select to authenticated
  using (bucket_id = 'memories' and (storage.foldername(name))[1] = auth.uid()::text);

-- 6) Two-step login support (does nothing until you switch it on in the site's Security panel) ----------------
-- Once an account has a verified authenticator app, every change to the database/storage needs the 6-digit code.
create or replace function public.mfa_ok() returns boolean language sql stable security definer set search_path = public, auth as $$
  select case
    when exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
    then coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    else true end
$$;
do $$
declare t text;
begin
  foreach t in array array['places', 'media', 'collections', 'profiles', 'links'] loop
    execute format('drop policy if exists "mfa insert" on %I', t);
    execute format('drop policy if exists "mfa update" on %I', t);
    execute format('drop policy if exists "mfa delete" on %I', t);
    execute format('create policy "mfa insert" on %I as restrictive for insert to authenticated with check (public.mfa_ok())', t);
    execute format('create policy "mfa update" on %I as restrictive for update to authenticated using (public.mfa_ok()) with check (public.mfa_ok())', t);
    execute format('create policy "mfa delete" on %I as restrictive for delete to authenticated using (public.mfa_ok())', t);
  end loop;
end $$;
drop policy if exists "mfa storage insert" on storage.objects;
drop policy if exists "mfa storage delete" on storage.objects;
create policy "mfa storage insert" on storage.objects as restrictive for insert to authenticated with check (public.mfa_ok());
create policy "mfa storage delete" on storage.objects as restrictive for delete to authenticated using (public.mfa_ok());

-- 7) CHECKS ---------------------------------------------------------------------------------------------------
-- Check A: tables in "public" WITHOUT row-level security. This must return NO ROWS.
select c.relname as table_without_rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
-- Check B: who can write? "anon" (visitors) must NOT appear next to insert/update/delete.
select table_name, grantee, string_agg(privilege_type, ', ') as can
  from information_schema.role_table_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated')
 group by table_name, grantee order by table_name, grantee;

-- OPTIONAL, do this LAST (after the new website is live): change your public web address handle so it no longer
-- looks like your email. Replace 'amit' with any name you like. Your front page keeps working either way.
-- update profiles set username = 'amit' where username = 'amitkr47.kumar';
