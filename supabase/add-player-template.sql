-- TANDORA: ADD ONE NEW PLAYER
-- 1. First create the login in Supabase: Authentication > Users > Add user.
-- 2. Replace the three values below, then run this entire file in SQL Editor.
-- 3. It is safe to rerun: it will not overwrite an existing character sheet.

do $$
declare
  player_email text := 'PLAYER_EMAIL_HERE';
  player_display_name text := 'PLAYER_NAME_HERE';
  first_character_name text := 'CHARACTER_NAME_HERE';
  player_id uuid;
  existing_role text;
begin
  select account.id into player_id
  from auth.users as account
  where lower(account.email) = lower(player_email);

  if player_id is null then
    raise exception 'No Supabase Auth user exists for %. Create that login under Authentication > Users first.', player_email;
  end if;

  select role into existing_role from public.profiles where id = player_id;
  if existing_role = 'dm' then
    raise exception '% is already a DM account. This script will not convert it to a player.', player_email;
  end if;

  insert into public.profiles (id, display_name, role)
  values (player_id, player_display_name, 'player')
  on conflict (id) do update
    set display_name = excluded.display_name;

  insert into public.character_sheets (owner_id, player_name, character_name, data)
  values (
    player_id,
    player_display_name,
    first_character_name,
    jsonb_build_object(
      'identity', jsonb_build_object(
        'name', first_character_name,
        'player', player_display_name,
        'campaign', 'Tandora',
        'race', '',
        'subrace', '',
        'className', '',
        'subclass', '',
        'level', 1
      )
    )
  )
  on conflict (owner_id) do nothing;

  raise notice 'Player % is ready. Their existing sheet, if any, was left untouched.', player_display_name;
end $$;
