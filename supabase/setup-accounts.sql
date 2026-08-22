-- Replace the two placeholder emails, then run this in the Supabase SQL Editor.
-- Create both users first in Authentication > Users > Add user.

-- Give the site owner the DM/admin role.
update public.profiles as profile
set display_name = 'Dungeon Master', role = 'dm'
from auth.users as account
where profile.id = account.id
  and lower(account.email) = lower('cobymenard@proton.me');

-- Give Creaigh's player a friendly roster name.
update public.profiles as profile
set display_name = 'JP'
from auth.users as account
where profile.id = account.id
  and lower(account.email) = lower('PLAYER_EMAIL_HERE');
