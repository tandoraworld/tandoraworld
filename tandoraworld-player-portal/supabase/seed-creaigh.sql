-- Replace PLAYER_EMAIL_HERE with Creaigh's player's Supabase login email.
-- This imports the character data currently published in the Tandora Codex.

with player_account as (
  select account.id
  from auth.users as account
  where lower(account.email) = lower('PLAYER_EMAIL_HERE')
), creaigh as (
  select jsonb_build_object(
    'identity', jsonb_build_object(
      'name', 'Creaigh''n Erffbox',
      'player', 'JP',
      'campaign', 'Secrets of the Time Accord',
      'ancestry', 'Mountain Dwarf',
      'className', 'Druid',
      'subclass', 'Circle of the Moon',
      'level', 6
    ),
    'vitals', jsonb_build_object(
      'armorClass', 16,
      'currentHp', 39,
      'maxHp', 51,
      'tempHp', 0,
      'speed', 25,
      'initiative', -1,
      'passivePerception', 12,
      'proficiencyBonus', 3
    ),
    'abilities', jsonb_build_object(
      'strength', 10,
      'dexterity', 8,
      'constitution', 14,
      'intelligence', 12,
      'wisdom', 14,
      'charisma', 14
    ),
    'deathSaves', jsonb_build_object('successes', 0, 'failures', 0),
    'conditions', '[]'::jsonb,
    'spellSlots', jsonb_build_array(
      jsonb_build_object('level', 1, 'used', 0, 'max', 4),
      jsonb_build_object('level', 2, 'used', 0, 'max', 3),
      jsonb_build_object('level', 3, 'used', 1, 'max', 3),
      jsonb_build_object('level', 4, 'used', 0, 'max', 0),
      jsonb_build_object('level', 5, 'used', 0, 'max', 0),
      jsonb_build_object('level', 6, 'used', 0, 'max', 0),
      jsonb_build_object('level', 7, 'used', 0, 'max', 0),
      jsonb_build_object('level', 8, 'used', 0, 'max', 0),
      jsonb_build_object('level', 9, 'used', 0, 'max', 0)
    ),
    'inventory', jsonb_build_array('Heavy Crossbow', 'Battle Axe'),
    'features', jsonb_build_array(
      'Druidcraft', 'Mold Earth', 'Shillelagh', 'Speak with Animals',
      'Animal Friendship', 'Cure Wounds', 'Entangle', 'Hold Person',
      'Flaming Sphere', 'Spike Growth', 'Spiderclimb', 'Wither and Bloom',
      'Lightning Bolt', 'Meld into Stone', 'Call Lightning', 'Tidalwave',
      'Erupting Earth'
    ),
    'notes', ''
  ) as data
)
insert into public.character_sheets (owner_id, player_name, character_name, data)
select player_account.id, 'JP', 'Creaigh''n Erffbox', creaigh.data
from player_account cross join creaigh
on conflict (owner_id) do update
set player_name = excluded.player_name,
    character_name = excluded.character_name,
    data = excluded.data;
