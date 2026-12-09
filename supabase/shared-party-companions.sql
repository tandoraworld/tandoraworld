-- Tandora shared Party Companions.
-- Run once in Supabase SQL Editor. Safe to run again.
-- Only companions explicitly marked "With the party" are exposed, through a
-- narrow read-only function that never reveals the rest of another sheet.

begin;

create table if not exists public.party_companion_state (
  id text primary key default 'party' check (id = 'party'),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

insert into public.party_companion_state (id)
values ('party')
on conflict (id) do nothing;

alter table public.party_companion_state enable row level security;

drop policy if exists party_companion_state_read_authenticated on public.party_companion_state;
create policy party_companion_state_read_authenticated
  on public.party_companion_state for select
  to authenticated
  using (true);

revoke all on table public.party_companion_state from anon;
revoke all on table public.party_companion_state from authenticated;
grant select on table public.party_companion_state to authenticated;

create or replace function public.get_party_companions()
returns table (
  sheet_id uuid,
  owner_id uuid,
  character_name text,
  companion_id text,
  companion jsonb
)
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to view party companions.' using errcode = '42501';
  end if;

  return query
  select
    sheet.id,
    sheet.owner_id,
    coalesce(nullif(sheet.data #>> '{identity,name}', ''), nullif(sheet.character_name, ''), 'Unknown character'),
    coalesce(nullif(entry.value ->> 'id', ''), sheet.id::text || '-' || entry.ordinality::text),
    jsonb_build_object(
      'id', coalesce(nullif(entry.value ->> 'id', ''), sheet.id::text || '-' || entry.ordinality::text),
      'name', left(coalesce(entry.value ->> 'name', 'Companion'), 160),
      'role', left(coalesce(entry.value ->> 'role', 'Other'), 80),
      'form', left(coalesce(entry.value ->> 'form', ''), 160),
      'creatureType', left(coalesce(entry.value ->> 'creatureType', ''), 120),
      'size', left(coalesce(entry.value ->> 'size', ''), 80),
      'armorClass', coalesce(entry.value -> 'armorClass', '0'::jsonb),
      'maxHp', coalesce(entry.value -> 'maxHp', '1'::jsonb),
      'currentHp', coalesce(entry.value -> 'currentHp', '0'::jsonb),
      'tempHp', coalesce(entry.value -> 'tempHp', '0'::jsonb),
      'speed', left(coalesce(entry.value ->> 'speed', ''), 160),
      'abilities', case when jsonb_typeof(entry.value -> 'abilities') = 'object' then entry.value -> 'abilities' else '{}'::jsonb end,
      'senses', left(coalesce(entry.value ->> 'senses', ''), 1000),
      'skills', left(coalesce(entry.value ->> 'skills', ''), 2000),
      'attacks', left(coalesce(entry.value ->> 'attacks', ''), 10000),
      'features', left(coalesce(entry.value ->> 'features', ''), 10000),
      'description', left(coalesce(entry.value ->> 'description', ''), 10000),
      'conditions', case when jsonb_typeof(entry.value -> 'conditions') = 'array' then entry.value -> 'conditions' else '[]'::jsonb end,
      'notes', left(coalesce(entry.value ->> 'notes', ''), 10000),
      'active', true
    )
  from public.character_sheets as sheet
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(sheet.data -> 'companions') = 'array' then sheet.data -> 'companions'
      else '[]'::jsonb
    end
  ) with ordinality as entry(value, ordinality)
  where lower(coalesce(entry.value ->> 'active', 'true')) not in ('false', '0', 'no')
  order by 3, lower(coalesce(entry.value ->> 'name', 'Companion'));
end;
$$;

revoke all on function public.get_party_companions() from public, anon;
grant execute on function public.get_party_companions() to authenticated;

create or replace function public.touch_party_companions_after_sheet_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.party_companion_state
    set updated_at = now(), updated_by = new.updated_by
    where id = 'party';
    return null;
  end if;

  if coalesce(old.data -> 'companions', '[]'::jsonb)
       is distinct from coalesce(new.data -> 'companions', '[]'::jsonb)
     or coalesce(old.data #>> '{identity,name}', old.character_name, '')
       is distinct from coalesce(new.data #>> '{identity,name}', new.character_name, '') then
    update public.party_companion_state
    set updated_at = now(), updated_by = new.updated_by
    where id = 'party';
  end if;
  return null;
end;
$$;

revoke all on function public.touch_party_companions_after_sheet_change() from public, anon, authenticated;

drop trigger if exists touch_party_companions_after_sheet_change_trigger on public.character_sheets;
create trigger touch_party_companions_after_sheet_change_trigger
after insert or update of data on public.character_sheets
for each row execute function public.touch_party_companions_after_sheet_change();

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'party_companion_state'
  ) then
    execute 'alter publication supabase_realtime add table public.party_companion_state';
  end if;
end;
$$;

commit;

select 'Shared Party Companions ready' as status;
