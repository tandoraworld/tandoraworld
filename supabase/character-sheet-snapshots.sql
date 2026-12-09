-- Tandora Player Portal: persistent named character-sheet saves.
-- Run once in Supabase SQL Editor. This file is rerunnable and erases nothing.

begin;

create table if not exists public.character_sheet_snapshots (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.character_sheets(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  data jsonb not null default '{}'::jsonb,
  snapshot_kind text not null default 'manual' check (snapshot_kind in ('manual', 'system', 'original')),
  snapshot_scope text not null default 'full' check (snapshot_scope in ('full', 'spellbook')),
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text not null default 'Tandora Portal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists character_sheet_snapshots_sheet_created_idx
  on public.character_sheet_snapshots (sheet_id, created_at desc);

alter table public.character_sheet_snapshots enable row level security;

drop policy if exists "Authorized users can read sheet snapshots" on public.character_sheet_snapshots;
create policy "Authorized users can read sheet snapshots"
  on public.character_sheet_snapshots for select
  to authenticated
  using (
    public.is_dm()
    or exists (
      select 1 from public.character_sheets as sheet
      where sheet.id = character_sheet_snapshots.sheet_id
        and sheet.owner_id = auth.uid()
    )
  );

drop policy if exists "Authorized users can create sheet snapshots" on public.character_sheet_snapshots;
create policy "Authorized users can create sheet snapshots"
  on public.character_sheet_snapshots for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and snapshot_kind in ('manual', 'system')
    and snapshot_scope = 'full'
    and (
      public.is_dm()
      or exists (
        select 1 from public.character_sheets as sheet
        where sheet.id = character_sheet_snapshots.sheet_id
          and sheet.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "Snapshot owners and DMs can update saves" on public.character_sheet_snapshots;
create policy "Snapshot owners and DMs can update saves"
  on public.character_sheet_snapshots for update
  to authenticated
  using (
    snapshot_kind <> 'original'
    and (public.is_dm() or created_by = auth.uid())
  )
  with check (
    snapshot_kind <> 'original'
    and snapshot_scope = 'full'
    and (public.is_dm() or created_by = auth.uid())
  );

drop policy if exists "Snapshot owners and DMs can delete saves" on public.character_sheet_snapshots;
create policy "Snapshot owners and DMs can delete saves"
  on public.character_sheet_snapshots for delete
  to authenticated
  using (
    snapshot_kind <> 'original'
    and (public.is_dm() or created_by = auth.uid())
  );

grant select, insert, update, delete on public.character_sheet_snapshots to authenticated;
revoke all on public.character_sheet_snapshots from anon;

commit;
