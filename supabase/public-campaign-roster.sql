-- Tandora player-visible campaign roster.
-- Run once in Supabase SQL Editor. Safe to run again.
-- Only the DM can create or change entries. Signed-in players can read only
-- entries that the DM explicitly marks visible; no character-sheet data is exposed.

begin;

create extension if not exists pgcrypto;

create table if not exists public.campaign_roster_entries (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('character_sheet', 'dm_creature')),
  source_id uuid not null,
  display_name text not null check (char_length(display_name) between 1 and 180),
  entry_kind text not null default 'pc' check (entry_kind in ('pc', 'npc', 'monster')),
  portrait_url text not null default '',
  is_visible boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (source_type, source_id)
);

create or replace function public.stamp_campaign_roster_entry()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists campaign_roster_entry_updated on public.campaign_roster_entries;
create trigger campaign_roster_entry_updated
  before update on public.campaign_roster_entries
  for each row execute function public.stamp_campaign_roster_entry();

alter table public.campaign_roster_entries enable row level security;

drop policy if exists campaign_roster_visible_read on public.campaign_roster_entries;
create policy campaign_roster_visible_read
  on public.campaign_roster_entries for select
  to authenticated
  using (is_visible or public.is_dm());

drop policy if exists campaign_roster_dm_insert on public.campaign_roster_entries;
create policy campaign_roster_dm_insert
  on public.campaign_roster_entries for insert
  to authenticated
  with check (public.is_dm());

drop policy if exists campaign_roster_dm_update on public.campaign_roster_entries;
create policy campaign_roster_dm_update
  on public.campaign_roster_entries for update
  to authenticated
  using (public.is_dm())
  with check (public.is_dm());

drop policy if exists campaign_roster_dm_delete on public.campaign_roster_entries;
create policy campaign_roster_dm_delete
  on public.campaign_roster_entries for delete
  to authenticated
  using (public.is_dm());

revoke all on table public.campaign_roster_entries from anon, authenticated;
grant select, insert, update, delete on table public.campaign_roster_entries to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'campaign_roster_entries'
  ) then
    execute 'alter publication supabase_realtime add table public.campaign_roster_entries';
  end if;
end;
$$;

commit;

select 'Player-visible campaign roster ready' as status;
