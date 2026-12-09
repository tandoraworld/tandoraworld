-- Tandora account names, character portraits, and private player/DM mailbox.
-- Run once in Supabase SQL Editor. Safe to run again.

begin;

alter table public.profiles
  add column if not exists portrait_url text not null default '',
  add column if not exists sheet_theme text not null default 'tandora';

create or replace function public.guard_portal_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.id := old.id;
  new.created_at := old.created_at;
  if not public.is_dm() then
    new.role := old.role;
  end if;
  new.display_name := left(trim(coalesce(new.display_name, '')), 80);
  if new.display_name = '' then raise exception 'Display name cannot be empty'; end if;
  new.portrait_url := left(trim(coalesce(new.portrait_url, '')), 2000);
  new.sheet_theme := lower(trim(coalesce(new.sheet_theme, 'tandora')));
  if new.sheet_theme not in ('tandora', 'moonlit', 'verdant', 'ember', 'amethyst') then new.sheet_theme := 'tandora'; end if;
  return new;
end;
$$;

drop trigger if exists guard_portal_profile_changes on public.profiles;
create trigger guard_portal_profile_changes
  before update on public.profiles
  for each row execute function public.guard_portal_profile_update();

drop policy if exists profiles_read_self_or_dm on public.profiles;
drop policy if exists profiles_read_self_dm_or_dm_profile on public.profiles;
create policy profiles_read_self_dm_or_dm_profile
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or role = 'dm' or public.is_dm());

drop policy if exists profiles_update_self_or_dm on public.profiles;
create policy profiles_update_self_or_dm
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_dm())
  with check (id = auth.uid() or public.is_dm());

grant update (display_name, portrait_url, sheet_theme) on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('character-portraits', 'character-portraits', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists character_portraits_public_read on storage.objects;
create policy character_portraits_public_read
  on storage.objects for select
  to public
  using (bucket_id = 'character-portraits');

drop policy if exists character_portraits_owner_insert on storage.objects;
create policy character_portraits_owner_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'character-portraits'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_dm())
  );

drop policy if exists character_portraits_owner_update on storage.objects;
create policy character_portraits_owner_update
  on storage.objects for update
  to authenticated
  using (bucket_id = 'character-portraits' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_dm()))
  with check (bucket_id = 'character-portraits' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_dm()));

drop policy if exists character_portraits_owner_delete on storage.objects;
create policy character_portraits_owner_delete
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'character-portraits' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_dm()));

create table if not exists public.portal_mailbox_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  message_kind text not null default 'message' check (message_kind in ('message', 'item_request', 'spell_request', 'override_request')),
  subject text not null check (char_length(trim(subject)) between 1 and 160),
  body text not null check (char_length(trim(body)) between 1 and 10000),
  request_status text not null default 'open' check (request_status in ('open', 'approved', 'declined', 'closed')),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index if not exists portal_mailbox_participants_idx
  on public.portal_mailbox_messages (recipient_id, sender_id, created_at desc);

create or replace function public.guard_portal_mailbox_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    new.sender_id := auth.uid();
    new.subject := left(trim(new.subject), 160);
    new.body := left(trim(new.body), 10000);
    new.request_status := 'open';
    new.read_at := null;
    if public.is_dm() then
      if not exists (select 1 from public.profiles where id = new.recipient_id and role = 'player') then
        raise exception 'The DM may send mailbox messages only to a player';
      end if;
    elsif not exists (select 1 from public.profiles where id = new.recipient_id and role = 'dm') then
      raise exception 'Players may send mailbox messages only to the DM';
    end if;
  else
    new.sender_id := old.sender_id;
    new.recipient_id := old.recipient_id;
    new.message_kind := old.message_kind;
    new.subject := old.subject;
    new.body := old.body;
    new.created_at := old.created_at;
    if not public.is_dm() then new.request_status := old.request_status; end if;
    if auth.uid() <> old.recipient_id then new.read_at := old.read_at; end if;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists guard_portal_mailbox_changes on public.portal_mailbox_messages;
create trigger guard_portal_mailbox_changes
  before insert or update on public.portal_mailbox_messages
  for each row execute function public.guard_portal_mailbox_message();

alter table public.portal_mailbox_messages enable row level security;

drop policy if exists portal_mailbox_participant_read on public.portal_mailbox_messages;
create policy portal_mailbox_participant_read
  on public.portal_mailbox_messages for select
  to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());

drop policy if exists portal_mailbox_sender_insert on public.portal_mailbox_messages;
create policy portal_mailbox_sender_insert
  on public.portal_mailbox_messages for insert
  to authenticated
  with check (sender_id = auth.uid());

drop policy if exists portal_mailbox_participant_update on public.portal_mailbox_messages;
create policy portal_mailbox_participant_update
  on public.portal_mailbox_messages for update
  to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid())
  with check (sender_id = auth.uid() or recipient_id = auth.uid());

revoke all on table public.portal_mailbox_messages from anon, authenticated;
grant select, insert, update on table public.portal_mailbox_messages to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'portal_mailbox_messages'
  ) then
    execute 'alter publication supabase_realtime add table public.portal_mailbox_messages';
  end if;
end;
$$;

commit;

select 'Account names, portraits, and mailbox ready' as status;
