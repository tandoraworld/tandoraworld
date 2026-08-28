-- Tandora DM-only Bestiary & NPC workspace.
-- Run once in Supabase SQL Editor before import-monster-manual.sql.
-- Safe to run again. Player accounts receive no rows from either table.

begin;

create extension if not exists pgcrypto;

create table if not exists public.bestiary_templates (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  name text not null check (char_length(name) between 1 and 180),
  source text not null default 'Imported bestiary',
  creature_type text not null default '',
  challenge_rating text not null default '',
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.dm_creatures (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.bestiary_templates(id) on delete set null,
  name text not null default 'New creature' check (char_length(name) between 1 and 180),
  creature_kind text not null default 'monster' check (creature_kind in ('monster', 'npc')),
  build_mode text not null default 'quick' check (build_mode in ('quick', 'full')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  archived boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists bestiary_templates_name_idx on public.bestiary_templates(lower(name));
create index if not exists bestiary_templates_type_idx on public.bestiary_templates(lower(creature_type));
create index if not exists dm_creatures_updated_at_idx on public.dm_creatures(updated_at desc);
create index if not exists dm_creatures_kind_idx on public.dm_creatures(creature_kind, archived);

create or replace function public.stamp_dm_creature()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  if auth.uid() is not null then
    new.updated_by = auth.uid();
    if tg_op = 'INSERT' and new.created_by is null then
      new.created_by = auth.uid();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists dm_creature_updated on public.dm_creatures;
create trigger dm_creature_updated
  before insert or update on public.dm_creatures
  for each row execute function public.stamp_dm_creature();

alter table public.bestiary_templates enable row level security;
alter table public.dm_creatures enable row level security;

drop policy if exists bestiary_templates_dm_read on public.bestiary_templates;
create policy bestiary_templates_dm_read
  on public.bestiary_templates for select
  to authenticated
  using (public.is_dm());

drop policy if exists dm_creatures_dm_read on public.dm_creatures;
create policy dm_creatures_dm_read
  on public.dm_creatures for select
  to authenticated
  using (public.is_dm());

drop policy if exists dm_creatures_dm_insert on public.dm_creatures;
create policy dm_creatures_dm_insert
  on public.dm_creatures for insert
  to authenticated
  with check (public.is_dm());

drop policy if exists dm_creatures_dm_update on public.dm_creatures;
create policy dm_creatures_dm_update
  on public.dm_creatures for update
  to authenticated
  using (public.is_dm())
  with check (public.is_dm());

drop policy if exists dm_creatures_dm_delete on public.dm_creatures;
create policy dm_creatures_dm_delete
  on public.dm_creatures for delete
  to authenticated
  using (public.is_dm());

revoke all on table public.bestiary_templates from anon, authenticated;
revoke all on table public.dm_creatures from anon, authenticated;
grant select on table public.bestiary_templates to authenticated;
grant select, insert, update, delete on table public.dm_creatures to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'dm_creatures'
  ) then
    execute 'alter publication supabase_realtime add table public.dm_creatures';
  end if;
end;
$$;

commit;

select 'DM-only Bestiary & NPC workspace ready' as status;
