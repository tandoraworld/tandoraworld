-- Tandora shared party Bag of Holding.
-- Run once in Supabase SQL Editor. Safe to run again.
-- Character-owned inventory remains on its original character sheet. Items
-- whose location is "bag" are exposed to signed-in party members through a
-- narrow read-only function without exposing the rest of anyone else's sheet.

begin;

create table if not exists public.party_bag_of_holding (
  id text primary key default 'party' check (id = 'party'),
  carrier_sheet_id uuid references public.character_sheets(id) on delete set null,
  carrier_owner_id uuid references public.profiles(id) on delete set null,
  carrier_character_name text not null default 'Unassigned',
  max_weight numeric not null default 500 check (max_weight > 0),
  max_volume numeric not null default 64 check (max_volume > 0),
  exterior_weight numeric not null default 15 check (exterior_weight >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

create or replace function public.prepare_party_bag_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_owner_id uuid;
  assigned_character_name text;
begin
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_dm() then
    -- Inventory-save triggers may touch updated_at as the active player. They
    -- cannot alter assignment or capacity; direct player updates remain
    -- blocked by RLS below.
    new.carrier_sheet_id := old.carrier_sheet_id;
    new.carrier_owner_id := old.carrier_owner_id;
    new.carrier_character_name := old.carrier_character_name;
    new.max_weight := old.max_weight;
    new.max_volume := old.max_volume;
    new.exterior_weight := old.exterior_weight;
  end if;

  if new.carrier_sheet_id is null then
    new.carrier_owner_id := null;
    new.carrier_character_name := 'Unassigned';
  else
    select
      sheet.owner_id,
      coalesce(nullif(sheet.data #>> '{identity,name}', ''), nullif(sheet.character_name, ''), 'Unknown character')
    into assigned_owner_id, assigned_character_name
    from public.character_sheets as sheet
    where sheet.id = new.carrier_sheet_id;

    if not found then
      raise exception 'The selected carrier does not have a character sheet.' using errcode = '23503';
    end if;

    new.carrier_owner_id := assigned_owner_id;
    new.carrier_character_name := assigned_character_name;
  end if;

  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

revoke all on function public.prepare_party_bag_assignment() from public, anon, authenticated;

drop trigger if exists prepare_party_bag_assignment_trigger on public.party_bag_of_holding;
create trigger prepare_party_bag_assignment_trigger
before insert or update on public.party_bag_of_holding
for each row execute function public.prepare_party_bag_assignment();

insert into public.party_bag_of_holding (id)
values ('party')
on conflict (id) do nothing;

alter table public.party_bag_of_holding enable row level security;

drop policy if exists party_bag_read_authenticated on public.party_bag_of_holding;
create policy party_bag_read_authenticated
  on public.party_bag_of_holding for select
  to authenticated
  using (true);

drop policy if exists party_bag_update_dm on public.party_bag_of_holding;
create policy party_bag_update_dm
  on public.party_bag_of_holding for update
  to authenticated
  using (public.is_dm())
  with check (public.is_dm());

revoke all on table public.party_bag_of_holding from anon;
revoke all on table public.party_bag_of_holding from authenticated;
grant select, update on table public.party_bag_of_holding to authenticated;

-- Return only inventory entries intentionally placed in the shared bag.
-- This keeps character notes, statistics, spells, and other private sheet data
-- outside the shared response.
create or replace function public.get_party_bag_contents()
returns table (
  sheet_id uuid,
  owner_id uuid,
  character_name text,
  item_id text,
  item jsonb
)
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to view the party bag.' using errcode = '42501';
  end if;

  return query
  select
    sheet.id,
    sheet.owner_id,
    coalesce(nullif(sheet.data #>> '{identity,name}', ''), nullif(sheet.character_name, ''), 'Unknown character'),
    coalesce(nullif(entry.value ->> 'id', ''), sheet.id::text || '-' || entry.ordinality::text),
    entry.value
  from public.character_sheets as sheet
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(sheet.data -> 'inventory') = 'array' then sheet.data -> 'inventory'
      else '[]'::jsonb
    end
  ) with ordinality as entry(value, ordinality)
  where coalesce(entry.value ->> 'location', 'carried') = 'bag'
  order by 3, lower(coalesce(entry.value ->> 'name', 'Unnamed item'));
end;
$$;

revoke all on function public.get_party_bag_contents() from public, anon;
grant execute on function public.get_party_bag_contents() to authenticated;

-- Any inventory change touches the one shared-bag row. Realtime clients can
-- then refresh the narrow shared contents without being granted access to
-- another player's complete character sheet.
create or replace function public.touch_party_bag_after_inventory_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(old.data -> 'inventory', '[]'::jsonb)
       is distinct from coalesce(new.data -> 'inventory', '[]'::jsonb)
     or coalesce(old.data #>> '{identity,name}', old.character_name, '')
       is distinct from coalesce(new.data #>> '{identity,name}', new.character_name, '') then
    update public.party_bag_of_holding
    set updated_at = now(), updated_by = new.updated_by
    where id = 'party';
  end if;
  return null;
end;
$$;

revoke all on function public.touch_party_bag_after_inventory_change() from public, anon, authenticated;

drop trigger if exists touch_party_bag_after_inventory_change_trigger on public.character_sheets;
create trigger touch_party_bag_after_inventory_change_trigger
after update of data on public.character_sheets
for each row execute function public.touch_party_bag_after_inventory_change();

-- Add the shared state table to Supabase Realtime without failing when rerun.
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'party_bag_of_holding'
  ) then
    execute 'alter publication supabase_realtime add table public.party_bag_of_holding';
  end if;
end;
$$;

commit;

select 'Shared party Bag of Holding ready' as status;
