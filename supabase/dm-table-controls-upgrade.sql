-- Tandora table controls upgrade.
-- Run once after player-portal.sql, dm-bestiary.sql, and shared-dice-feed.sql.
-- Safe to run again. Adds correctly attributed creature rolls, DM-owned
-- player-style NPC sheets, truly DM-only weapon backlash details, and
-- server-rolled private death saves visible only to the DM.

begin;

alter table public.character_sheets alter column owner_id drop not null;
alter table public.character_sheets
  add column if not exists sheet_kind text not null default 'player',
  add column if not exists source_creature_id uuid references public.dm_creatures(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'character_sheets_sheet_kind_check') then
    alter table public.character_sheets add constraint character_sheets_sheet_kind_check
      check (sheet_kind in ('player', 'dm-npc'));
  end if;
end;
$$;

create unique index if not exists character_sheets_source_creature_idx
  on public.character_sheets(source_creature_id) where source_creature_id is not null;

drop policy if exists character_sheets_delete_dm on public.character_sheets;
create policy character_sheets_delete_dm
  on public.character_sheets for delete
  to authenticated
  using (public.is_dm());

grant delete on table public.character_sheets to authenticated;

alter table public.dice_rolls
  add column if not exists actor_type text not null default 'character',
  add column if not exists creature_id uuid references public.dm_creatures(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'dice_rolls_actor_type_check') then
    alter table public.dice_rolls add constraint dice_rolls_actor_type_check
      check (actor_type in ('character', 'creature'));
  end if;
end;
$$;

create or replace function public.prepare_dice_roll_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid := auth.uid();
  verified_character_name text;
begin
  if caller_id is null then
    raise exception 'You must be signed in to roll.' using errcode = '42501';
  end if;

  if new.actor_type = 'creature' then
    if not public.is_dm() or new.creature_id is null then
      raise exception 'Only the DM can roll for a saved creature.' using errcode = '42501';
    end if;
    select creature.name into verified_character_name
    from public.dm_creatures as creature
    where creature.id = new.creature_id and not creature.archived;
    if not found then
      raise exception 'That creature is unavailable.' using errcode = '42501';
    end if;
    new.sheet_id := null;
  else
    new.actor_type := 'character';
    new.creature_id := null;
    select coalesce(nullif(sheet.data #>> '{identity,name}', ''), nullif(sheet.character_name, ''), 'Character')
      into verified_character_name
    from public.character_sheets as sheet
    where sheet.id = new.sheet_id
      and (sheet.owner_id = caller_id or public.is_dm());
    if not found then
      raise exception 'You cannot roll for that character.' using errcode = '42501';
    end if;
  end if;

  new.user_id := caller_id;
  new.character_name := verified_character_name;
  new.mode := 'digital';
  new.created_at := now();
  return new;
end;
$$;

revoke all on function public.prepare_dice_roll_insert() from public, anon, authenticated;

create table if not exists public.weapon_backlash_secrets (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.character_sheets(id) on delete cascade,
  attack_id text not null,
  action_id text not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (sheet_id, attack_id, action_id)
);

create or replace function public.stamp_weapon_backlash_secret()
returns trigger language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

drop trigger if exists weapon_backlash_secret_updated on public.weapon_backlash_secrets;
create trigger weapon_backlash_secret_updated before insert or update on public.weapon_backlash_secrets
for each row execute function public.stamp_weapon_backlash_secret();

alter table public.weapon_backlash_secrets enable row level security;
drop policy if exists weapon_backlash_secrets_dm_all on public.weapon_backlash_secrets;
create policy weapon_backlash_secrets_dm_all on public.weapon_backlash_secrets
for all to authenticated using (public.is_dm()) with check (public.is_dm());

revoke all on table public.weapon_backlash_secrets from anon, authenticated;
grant select, insert, update, delete on table public.weapon_backlash_secrets to authenticated;

create table if not exists public.private_death_saves (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.character_sheets(id) on delete cascade,
  roller_id uuid not null references auth.users(id) on delete cascade,
  character_name text not null,
  natural_roll integer not null check (natural_roll between 1 and 20),
  outcome text not null check (outcome in ('success', 'failure', 'critical-success', 'critical-failure')),
  marks integer not null default 1 check (marks between 1 and 3),
  code_message text not null,
  created_at timestamptz not null default now()
);

create index if not exists private_death_saves_sheet_created_idx
  on public.private_death_saves(sheet_id, created_at desc);

alter table public.private_death_saves enable row level security;
drop policy if exists private_death_saves_dm_select on public.private_death_saves;
create policy private_death_saves_dm_select on public.private_death_saves
for select to authenticated using (public.is_dm());
drop policy if exists private_death_saves_dm_delete on public.private_death_saves;
create policy private_death_saves_dm_delete on public.private_death_saves
for delete to authenticated using (public.is_dm());

revoke all on table public.private_death_saves from anon, authenticated;
grant select, delete on table public.private_death_saves to authenticated;

drop function if exists public.roll_private_death_save(uuid);
create function public.roll_private_death_save(p_sheet_id uuid)
returns table(code_message text, natural_roll integer, outcome text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid := auth.uid();
  target_sheet public.character_sheets%rowtype;
  rolled integer;
  result_kind text;
  result_marks integer := 1;
  result_code text;
  private_enabled boolean;
  reveal_roll_to_player boolean;
  existing_successes integer;
  existing_failures integer;
begin
  if caller_id is null then
    raise exception 'You must be signed in to make a death save.' using errcode = '42501';
  end if;

  select * into target_sheet
  from public.character_sheets as sheet
  where sheet.id = p_sheet_id
    and (sheet.owner_id = caller_id or public.is_dm())
  for update;
  if not found then
    raise exception 'You cannot roll for that character.' using errcode = '42501';
  end if;

  private_enabled := coalesce((target_sheet.data #>> '{settings,privateDeathSaves,enabled}')::boolean, false);
  if not private_enabled then
    raise exception 'Private death saves are not enabled for this character.' using errcode = '22023';
  end if;
  reveal_roll_to_player := coalesce((target_sheet.data #>> '{settings,privateDeathSaves,revealRollToPlayer}')::boolean, false);

  select
    coalesce(sum(case when history.outcome in ('success', 'critical-success') then history.marks else 0 end), 0)::integer,
    coalesce(sum(case when history.outcome in ('failure', 'critical-failure') then history.marks else 0 end), 0)::integer
  into existing_successes, existing_failures
  from public.private_death_saves as history
  where history.sheet_id = target_sheet.id;
  if existing_successes >= 3 or existing_failures >= 3 then
    raise exception 'This private death-save sequence is resolved. Ask the DM to reset it.' using errcode = '22023';
  end if;

  rolled := floor(random() * 20)::integer + 1;
  if rolled = 20 then
    result_kind := 'critical-success';
    result_marks := 3;
    result_code := coalesce(nullif(target_sheet.data #>> '{settings,privateDeathSaves,successCode}', ''), 'The soul still answers.');
  elsif rolled >= 10 then
    result_kind := 'success';
    result_code := coalesce(nullif(target_sheet.data #>> '{settings,privateDeathSaves,successCode}', ''), 'The soul still answers.');
  elsif rolled = 1 then
    result_kind := 'critical-failure';
    result_marks := 2;
    result_code := coalesce(nullif(target_sheet.data #>> '{settings,privateDeathSaves,failureCode}', ''), 'The shadows draw nearer.');
  else
    result_kind := 'failure';
    result_code := coalesce(nullif(target_sheet.data #>> '{settings,privateDeathSaves,failureCode}', ''), 'The shadows draw nearer.');
  end if;

  insert into public.private_death_saves (
    sheet_id, roller_id, character_name, natural_roll, outcome, marks, code_message
  ) values (
    target_sheet.id,
    caller_id,
    coalesce(nullif(target_sheet.data #>> '{identity,name}', ''), nullif(target_sheet.character_name, ''), 'Character'),
    rolled,
    result_kind,
    result_marks,
    result_code
  );

  return query select
    result_code,
    case when public.is_dm() or reveal_roll_to_player then rolled else null end,
    case when public.is_dm() or reveal_roll_to_player then result_kind else null end;
end;
$$;

revoke all on function public.roll_private_death_save(uuid) from public, anon;
grant execute on function public.roll_private_death_save(uuid) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'private_death_saves'
  ) then
    alter publication supabase_realtime add table public.private_death_saves;
  end if;
end;
$$;

commit;

select 'DM table controls upgrade ready' as status;
