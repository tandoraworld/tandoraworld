-- Tandora shared digital-dice feed.
-- Run once in Supabase SQL Editor. Safe to run again.

begin;

create extension if not exists pgcrypto;

create table if not exists public.dice_rolls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sheet_id uuid references public.character_sheets(id) on delete set null,
  character_name text not null check (char_length(character_name) between 1 and 120),
  message text not null check (char_length(message) between 1 and 1200),
  mode text not null default 'digital' check (mode = 'digital'),
  critical text not null default '' check (critical in ('', 'critical-success', 'critical-failure')),
  created_at timestamptz not null default now()
);

create index if not exists dice_rolls_created_at_idx on public.dice_rolls(created_at desc);

-- Derive identity and ownership on the server. The browser cannot impersonate
-- another character by changing its request before it reaches Supabase.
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

  select coalesce(
    nullif(sheet.data #>> '{identity,name}', ''),
    nullif(sheet.character_name, ''),
    'Character'
  )
  into verified_character_name
  from public.character_sheets as sheet
  where sheet.id = new.sheet_id
    and (sheet.owner_id = caller_id or public.is_dm());

  if not found then
    raise exception 'You cannot roll for that character.' using errcode = '42501';
  end if;

  new.user_id := caller_id;
  new.character_name := verified_character_name;
  new.mode := 'digital';
  new.created_at := now();
  return new;
end;
$$;

revoke all on function public.prepare_dice_roll_insert() from public, anon, authenticated;

drop trigger if exists prepare_dice_roll_insert_trigger on public.dice_rolls;
create trigger prepare_dice_roll_insert_trigger
before insert on public.dice_rolls
for each row execute function public.prepare_dice_roll_insert();

-- Keep the campaign ledger deliberately small and free-tier friendly.
create or replace function public.prune_dice_roll_history()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.dice_rolls
  where id in (
    select id
    from public.dice_rolls
    order by created_at desc, id desc
    offset 100
  );
  return null;
end;
$$;

revoke all on function public.prune_dice_roll_history() from public, anon, authenticated;

drop trigger if exists prune_dice_roll_history_trigger on public.dice_rolls;
create trigger prune_dice_roll_history_trigger
after insert on public.dice_rolls
for each statement execute function public.prune_dice_roll_history();

alter table public.dice_rolls enable row level security;

drop policy if exists dice_rolls_read_authenticated on public.dice_rolls;
create policy dice_rolls_read_authenticated
  on public.dice_rolls for select
  to authenticated
  using (true);

drop policy if exists dice_rolls_insert_self on public.dice_rolls;
create policy dice_rolls_insert_self
  on public.dice_rolls for insert
  to authenticated
  with check (user_id = auth.uid() and mode = 'digital');

drop policy if exists dice_rolls_delete_dm on public.dice_rolls;
create policy dice_rolls_delete_dm
  on public.dice_rolls for delete
  to authenticated
  using (public.is_dm());

revoke all on table public.dice_rolls from anon;
revoke all on table public.dice_rolls from authenticated;
grant select, insert, delete on table public.dice_rolls to authenticated;

-- Add the table to Supabase Realtime without failing when rerun.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'dice_rolls'
     ) then
    execute 'alter publication supabase_realtime add table public.dice_rolls';
  end if;
end;
$$;

commit;

select 'Shared dice feed ready' as status;
