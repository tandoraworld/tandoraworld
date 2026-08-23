-- Creaigh spellbook recovery.
-- Run AFTER character-sheet-snapshots.sql.
-- This stores the original Obsidian spellbook as a protected baseline, creates
-- a full safety save of the current sheet, and restores only missing spells.
-- Current spells, HP, weapons, notes, features, and every other field remain.

begin;

with target as (
  select id, data
  from public.character_sheets
  where lower(character_name) = lower('Creaigh''n Erffbox')
  order by updated_at desc
  limit 1
), original_spellbook as (
  select jsonb_build_array(
    jsonb_build_object('name', 'Druidcraft', 'level', 0),
    jsonb_build_object('name', 'Mold Earth', 'level', 0),
    jsonb_build_object('name', 'Shillelagh', 'level', 0),
    jsonb_build_object('name', 'Speak with Animals', 'level', 1),
    jsonb_build_object('name', 'Animal Friendship', 'level', 1),
    jsonb_build_object('name', 'Cure Wounds', 'level', 1),
    jsonb_build_object('name', 'Entangle', 'level', 1),
    jsonb_build_object('name', 'Hold Person', 'level', 2),
    jsonb_build_object('name', 'Flaming Sphere', 'level', 2),
    jsonb_build_object('name', 'Spike Growth', 'level', 2),
    jsonb_build_object('name', 'Spiderclimb', 'level', 2),
    jsonb_build_object('name', 'Wither and Bloom', 'level', 2),
    jsonb_build_object('name', 'Lightning Bolt', 'level', 3),
    jsonb_build_object('name', 'Meld into Stone', 'level', 3),
    jsonb_build_object('name', 'Call Lightning', 'level', 3),
    jsonb_build_object('name', 'Tidalwave', 'level', 3),
    jsonb_build_object('name', 'Erupting Earth', 'level', 3)
  ) as spells
)
insert into public.character_sheet_snapshots (
  sheet_id, label, data, snapshot_kind, snapshot_scope, created_by_name
)
select
  target.id,
  'Original Obsidian spellbook',
  jsonb_build_object('spells', original_spellbook.spells),
  'original',
  'spellbook',
  'Original Creaigh import'
from target cross join original_spellbook
where not exists (
  select 1 from public.character_sheet_snapshots as snapshot
  where snapshot.sheet_id = target.id
    and snapshot.snapshot_kind = 'original'
    and snapshot.label = 'Original Obsidian spellbook'
);

insert into public.character_sheet_snapshots (
  sheet_id, label, data, snapshot_kind, snapshot_scope, created_by_name
)
select
  target.id,
  'Before original spellbook recovery',
  target.data,
  'system',
  'full',
  'Supabase recovery script'
from (
  select id, data
  from public.character_sheets
  where lower(character_name) = lower('Creaigh''n Erffbox')
  order by updated_at desc
  limit 1
) as target;

with target as (
  select id
  from public.character_sheets
  where lower(character_name) = lower('Creaigh''n Erffbox')
  order by updated_at desc
  limit 1
), original_spellbook as (
  select jsonb_build_array(
    jsonb_build_object('name', 'Druidcraft', 'level', 0),
    jsonb_build_object('name', 'Mold Earth', 'level', 0),
    jsonb_build_object('name', 'Shillelagh', 'level', 0),
    jsonb_build_object('name', 'Speak with Animals', 'level', 1),
    jsonb_build_object('name', 'Animal Friendship', 'level', 1),
    jsonb_build_object('name', 'Cure Wounds', 'level', 1),
    jsonb_build_object('name', 'Entangle', 'level', 1),
    jsonb_build_object('name', 'Hold Person', 'level', 2),
    jsonb_build_object('name', 'Flaming Sphere', 'level', 2),
    jsonb_build_object('name', 'Spike Growth', 'level', 2),
    jsonb_build_object('name', 'Spiderclimb', 'level', 2),
    jsonb_build_object('name', 'Wither and Bloom', 'level', 2),
    jsonb_build_object('name', 'Lightning Bolt', 'level', 3),
    jsonb_build_object('name', 'Meld into Stone', 'level', 3),
    jsonb_build_object('name', 'Call Lightning', 'level', 3),
    jsonb_build_object('name', 'Tidalwave', 'level', 3),
    jsonb_build_object('name', 'Erupting Earth', 'level', 3)
  ) as spells
)
update public.character_sheets as sheet
set data = jsonb_set(
  sheet.data,
  '{spells}',
  (
    select jsonb_agg(combined.spell order by (combined.spell ->> 'level')::integer, lower(combined.spell ->> 'name'))
    from (
      select current_spell as spell
      from jsonb_array_elements(coalesce(sheet.data -> 'spells', '[]'::jsonb)) as current_spell
      union all
      select original_spell as spell
      from jsonb_array_elements(original_spellbook.spells) as original_spell
      where not exists (
        select 1
        from jsonb_array_elements(coalesce(sheet.data -> 'spells', '[]'::jsonb)) as current_spell
        where lower(current_spell ->> 'name') = lower(original_spell ->> 'name')
      )
    ) as combined
  ),
  true
)
from target cross join original_spellbook
where sheet.id = target.id;

commit;

select spell ->> 'name' as spell, spell ->> 'level' as level
from public.character_sheets as sheet
cross join lateral jsonb_array_elements(sheet.data -> 'spells') as spell
where lower(sheet.character_name) = lower('Creaigh''n Erffbox')
order by (spell ->> 'level')::integer, lower(spell ->> 'name');
