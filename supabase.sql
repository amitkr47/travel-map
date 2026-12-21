-- Run this once in Supabase: SQL Editor > New query > paste > Run

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null
);
create table places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  lat double precision not null,
  lon double precision not null,
  created_at timestamptz default now()
);
create table media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  place_id uuid not null references places(id) on delete cascade,
  kind text not null check (kind in ('photo','video')),
  url text not null,
  path text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table places enable row level security;
alter table media enable row level security;

-- Everyone can view. Only the owner can change their own rows.
create policy "view profiles" on profiles for select using (true);
create policy "view places" on places for select using (true);
create policy "view media" on media for select using (true);
create policy "own places" on places for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own media" on media for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Every new account automatically gets a username (the part of the email before @)
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username) values (new.id, lower(split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- In case you already created your user before running this script
insert into profiles (id, username)
  select id, lower(split_part(email, '@', 1)) from auth.users
  on conflict do nothing;

-- Photo storage (public to view, only owner can upload/delete in their own folder)
insert into storage.buckets (id, name, public) values ('memories', 'memories', true);
create policy "upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'memories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'memories' and (storage.foldername(name))[1] = auth.uid()::text);
