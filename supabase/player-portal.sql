-- Tandora Player Portal: schema, authentication profiles, row-level security,
-- and live character-sheet updates. Run once in the Supabase SQL Editor.

begin;

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Adventurer' check (char_length(display_name) between 1 and 80),
  role text not null default 'player' check (role in ('player', 'dm')),
  created_at timestamptz not null default now()
);

create table if not exists public.character_sheets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  player_name text not null default 'Player' check (char_length(player_name) between 1 and 80),
  character_name text not null default 'New Adventurer' check (char_length(character_name) between 1 and 120),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  player_full_edit_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.character_sheets
  add column if not exists player_full_edit_enabled boolean not null default false;

create index if not exists character_sheets_owner_id_idx on public.character_sheets(owner_id);
create index if not exists character_sheets_updated_at_idx on public.character_sheets(updated_at desc);

create or replace function public.handle_new_portal_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Adventurer'
    ),
    'player'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_for_portal on auth.users;
create trigger on_auth_user_created_for_portal
  after insert on auth.users
  for each row execute procedure public.handle_new_portal_user();

-- Backfill profiles if accounts existed before this script was installed.
insert into public.profiles (id, display_name, role)
select
  users.id,
  coalesce(
    nullif(trim(users.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), ''),
    'Adventurer'
  ),
  'player'
from auth.users as users
on conflict (id) do nothing;

create or replace function public.is_dm()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'dm'
  );
$$;

create or replace function public.stamp_character_sheet()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  if auth.uid() is not null then
    new.updated_by = auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists character_sheet_updated on public.character_sheets;
create trigger character_sheet_updated
  before insert or update on public.character_sheets
  for each row execute procedure public.stamp_character_sheet();

alter table public.profiles enable row level security;
alter table public.character_sheets enable row level security;

drop policy if exists profiles_read_self_or_dm on public.profiles;
create policy profiles_read_self_or_dm
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_dm());

drop policy if exists character_sheets_read_owner_or_dm on public.character_sheets;
create policy character_sheets_read_owner_or_dm
  on public.character_sheets for select
  to authenticated
  using (owner_id = auth.uid() or public.is_dm());

drop policy if exists character_sheets_update_owner_or_dm on public.character_sheets;
create policy character_sheets_update_owner_or_dm
  on public.character_sheets for update
  to authenticated
  using (owner_id = auth.uid() or public.is_dm())
  with check (owner_id = auth.uid() or public.is_dm());

drop policy if exists character_sheets_insert_dm on public.character_sheets;
create policy character_sheets_insert_dm
  on public.character_sheets for insert
  to authenticated
  with check (public.is_dm());

revoke all on table public.profiles from anon;
revoke all on table public.character_sheets from anon;
revoke all on table public.profiles from authenticated;
revoke all on table public.character_sheets from authenticated;
revoke all on function public.is_dm() from public;
grant select on table public.profiles to authenticated;
grant select, insert, update on table public.character_sheets to authenticated;
grant execute on function public.is_dm() to authenticated;

-- Supabase Realtime uses this publication. The guarded block is rerunnable.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'character_sheets'
     ) then
    execute 'alter publication supabase_realtime add table public.character_sheets';
  end if;
end;
$$;

commit;
