-- Tandora Player Portal: protect permanent character-build data.
-- Run once in Supabase SQL Editor after deploying the matching portal update.

begin;

create or replace function public.guard_character_sheet_build_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  old_vitals jsonb;
  new_vitals jsonb;
  old_checks jsonb;
  new_checks jsonb;
  old_check jsonb;
  new_check jsonb;
  check_key text;
  old_slots jsonb;
  new_slots jsonb;
  protected_slots jsonb := '[]'::jsonb;
  old_slot jsonb;
  new_slot jsonb;
  slot_index integer;
  slot_count integer;
begin
  -- Service-role work and DM updates remain unrestricted.
  if auth.uid() is null or public.is_dm() then
    return new;
  end if;

  -- These top-level values are controlled by the DM.
  new.owner_id := old.owner_id;
  new.player_name := old.player_name;
  new.character_name := old.character_name;

  -- Preserve complete character-build sections from the saved DM version.
  new.data := jsonb_set(new.data, '{identity}', coalesce(old.data -> 'identity', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{abilities}', coalesce(old.data -> 'abilities', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{attacks}', coalesce(old.data -> 'attacks', '[]'::jsonb), true);
  new.data := jsonb_set(new.data, '{choices}', coalesce(old.data -> 'choices', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{features}', coalesce(old.data -> 'features', '[]'::jsonb), true);
  new.data := jsonb_set(new.data, '{training}', coalesce(old.data -> 'training', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{settings}', coalesce(old.data -> 'settings', '{"autoSpellSlots": true}'::jsonb), true);

  -- Current and temporary HP remain live; the remaining vitals are DM-controlled.
  old_vitals := coalesce(old.data -> 'vitals', '{}'::jsonb);
  new_vitals := coalesce(new.data -> 'vitals', '{}'::jsonb)
    - array['armorClass', 'maxHp', 'speed', 'initiative', 'passivePerception', 'proficiencyBonus'];
  new_vitals := new_vitals || jsonb_build_object(
    'armorClass', coalesce(old_vitals -> 'armorClass', '10'::jsonb),
    'maxHp', coalesce(old_vitals -> 'maxHp', '10'::jsonb),
    'speed', coalesce(old_vitals -> 'speed', '30'::jsonb),
    'initiative', coalesce(old_vitals -> 'initiative', '0'::jsonb),
    'passivePerception', coalesce(old_vitals -> 'passivePerception', '10'::jsonb),
    'proficiencyBonus', coalesce(old_vitals -> 'proficiencyBonus', '2'::jsonb)
  );
  new.data := jsonb_set(new.data, '{vitals}', new_vitals, true);

  -- Players may change Normal/ADV/DIS, but proficiency and expertise remain DM-controlled.
  old_checks := coalesce(old.data -> 'skills', '{}'::jsonb);
  new_checks := coalesce(new.data -> 'skills', '{}'::jsonb);
  for check_key in select jsonb_object_keys(old_checks || new_checks)
  loop
    old_check := coalesce(old_checks -> check_key, '{}'::jsonb);
    new_check := coalesce(new_checks -> check_key, '{}'::jsonb);
    new_check := jsonb_set(new_check, '{proficiency}', coalesce(old_check -> 'proficiency', '0'::jsonb), true);
    new_checks := jsonb_set(new_checks, array[check_key], new_check, true);
  end loop;
  new.data := jsonb_set(new.data, '{skills}', new_checks, true);

  old_checks := coalesce(old.data -> 'savingThrows', '{}'::jsonb);
  new_checks := coalesce(new.data -> 'savingThrows', '{}'::jsonb);
  for check_key in select jsonb_object_keys(old_checks || new_checks)
  loop
    old_check := coalesce(old_checks -> check_key, '{}'::jsonb);
    new_check := coalesce(new_checks -> check_key, '{}'::jsonb);
    new_check := jsonb_set(new_check, '{proficiency}', coalesce(old_check -> 'proficiency', '0'::jsonb), true);
    new_checks := jsonb_set(new_checks, array[check_key], new_check, true);
  end loop;
  new.data := jsonb_set(new.data, '{savingThrows}', new_checks, true);

  -- Expended slots remain live; level labels and maximums remain DM-controlled.
  old_slots := coalesce(old.data -> 'spellSlots', '[]'::jsonb);
  new_slots := coalesce(new.data -> 'spellSlots', '[]'::jsonb);
  slot_count := greatest(jsonb_array_length(old_slots), jsonb_array_length(new_slots), 9);
  for slot_index in 0..slot_count - 1
  loop
    old_slot := coalesce(old_slots -> slot_index, '{}'::jsonb);
    new_slot := coalesce(new_slots -> slot_index, '{}'::jsonb);
    new_slot := jsonb_set(new_slot, '{level}', coalesce(old_slot -> 'level', to_jsonb(slot_index + 1)), true);
    new_slot := jsonb_set(new_slot, '{max}', coalesce(old_slot -> 'max', '0'::jsonb), true);
    protected_slots := protected_slots || jsonb_build_array(new_slot);
  end loop;
  new.data := jsonb_set(new.data, '{spellSlots}', protected_slots, true);

  -- Inspiration, current/temp HP, conditions, death saves, check roll modes,
  -- expended slots, spells, inventory, and notes remain player-editable.
  return new;
end;
$$;

drop trigger if exists character_sheet_guard_build_fields on public.character_sheets;
create trigger character_sheet_guard_build_fields
  before update on public.character_sheets
  for each row execute procedure public.guard_character_sheet_build_fields();

revoke all on function public.guard_character_sheet_build_fields() from public;

commit;
