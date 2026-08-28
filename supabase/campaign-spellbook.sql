-- Tandora shared campaign spellbook.
-- Run once in Supabase SQL Editor after the normal player portal schema.
-- Safe to run again. Signed-in users can read the campaign catalog, but all
-- changes pass through narrow permission-checked functions.

begin;

create table if not exists public.campaign_spells (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_by_sheet_id uuid not null references public.character_sheets(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  approved boolean not null default false,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists campaign_spells_sheet_name_unique
  on public.campaign_spells (created_by_sheet_id, lower(name));
create index if not exists campaign_spells_approved_name_index
  on public.campaign_spells (approved, lower(name));

alter table public.campaign_spells enable row level security;

drop policy if exists campaign_spells_read_authenticated on public.campaign_spells;
create policy campaign_spells_read_authenticated
  on public.campaign_spells for select
  to authenticated
  using (true);

revoke all on table public.campaign_spells from anon;
revoke all on table public.campaign_spells from authenticated;
grant select on table public.campaign_spells to authenticated;

create or replace function public.save_campaign_spell(
  p_spell_id uuid,
  p_sheet_id uuid,
  p_data jsonb
)
returns setof public.campaign_spells
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  sheet_owner_id uuid;
  spell_name text;
  clean_data jsonb;
  existing public.campaign_spells%rowtype;
begin
  if caller_id is null then
    raise exception 'You must be signed in to save a campaign spell.' using errcode = '42501';
  end if;
  if p_sheet_id is null then
    raise exception 'A source character sheet is required.' using errcode = '22023';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Spell data must be a JSON object.' using errcode = '22023';
  end if;

  select owner_id into sheet_owner_id
  from public.character_sheets
  where id = p_sheet_id;
  if not found then
    raise exception 'The source character sheet does not exist.' using errcode = '23503';
  end if;
  if sheet_owner_id <> caller_id and not public.is_dm() then
    raise exception 'You may only share spells from your own character sheet.' using errcode = '42501';
  end if;

  spell_name := left(trim(coalesce(p_data ->> 'name', '')), 160);
  if spell_name = '' then
    raise exception 'A campaign spell needs a name.' using errcode = '22023';
  end if;
  clean_data := (p_data - array[
    'campaignSpellId', 'campaignCreatedBy', 'campaignCreatedBySheetId',
    'campaignApproved', 'campaignApprovedAt'
  ]) || jsonb_build_object('name', spell_name, 'isCustom', true);

  if p_spell_id is not null then
    select * into existing from public.campaign_spells where id = p_spell_id for update;
    if not found then
      raise exception 'That campaign spell no longer exists.' using errcode = 'P0002';
    end if;
    if existing.created_by_sheet_id <> p_sheet_id then
      raise exception 'The campaign spell belongs to a different character sheet.' using errcode = '42501';
    end if;

    return query
    update public.campaign_spells
    set name = spell_name,
        data = clean_data,
        approved = case when data is distinct from clean_data or name is distinct from spell_name then false else approved end,
        approved_by = case when data is distinct from clean_data or name is distinct from spell_name then null else approved_by end,
        approved_at = case when data is distinct from clean_data or name is distinct from spell_name then null else approved_at end,
        updated_at = now()
    where id = p_spell_id
    returning *;
    return;
  end if;

  select * into existing
  from public.campaign_spells
  where created_by_sheet_id = p_sheet_id and lower(name) = lower(spell_name)
  for update;

  if found then
    return query
    update public.campaign_spells
    set data = clean_data,
        approved = case when data is distinct from clean_data then false else approved end,
        approved_by = case when data is distinct from clean_data then null else approved_by end,
        approved_at = case when data is distinct from clean_data then null else approved_at end,
        updated_at = now()
    where id = existing.id
    returning *;
  else
    return query
    insert into public.campaign_spells (created_by, created_by_sheet_id, name, data)
    values (caller_id, p_sheet_id, spell_name, clean_data)
    returning *;
  end if;
end;
$$;

revoke all on function public.save_campaign_spell(uuid, uuid, jsonb) from public, anon;
grant execute on function public.save_campaign_spell(uuid, uuid, jsonb) to authenticated;

create or replace function public.set_campaign_spell_approval(
  p_spell_id uuid,
  p_approved boolean
)
returns setof public.campaign_spells
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_dm() then
    raise exception 'Only the DM may approve campaign spells.' using errcode = '42501';
  end if;

  return query
  update public.campaign_spells
  set approved = coalesce(p_approved, false),
      approved_by = case when coalesce(p_approved, false) then auth.uid() else null end,
      approved_at = case when coalesce(p_approved, false) then now() else null end,
      updated_at = now()
  where id = p_spell_id
  returning *;

  if not found then
    raise exception 'That campaign spell no longer exists.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_campaign_spell_approval(uuid, boolean) from public, anon;
grant execute on function public.set_campaign_spell_approval(uuid, boolean) to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'campaign_spells'
  ) then
    execute 'alter publication supabase_realtime add table public.campaign_spells';
  end if;
end;
$$;

commit;

select 'Shared campaign spellbook ready' as status;
