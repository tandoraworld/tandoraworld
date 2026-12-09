-- Tandora Player Portal: protect permanent character-build data.
-- Run once in Supabase SQL Editor after deploying the matching portal update.

begin;

alter table public.character_sheets
  add column if not exists player_full_edit_enabled boolean not null default false;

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
  old_attacks jsonb;
  new_attacks jsonb;
  protected_attacks jsonb := '[]'::jsonb;
  old_attack jsonb;
  new_attack jsonb;
  protected_attack jsonb;
  attack_index integer;
  maximum_charges integer;
  current_charges integer;
  old_bio jsonb;
  new_bio jsonb;
  protected_bio jsonb := '[]'::jsonb;
  bio_entry jsonb;
  bio_index integer;
  player_display_name text;
  old_slots jsonb;
  new_slots jsonb;
  protected_slots jsonb := '[]'::jsonb;
  old_slot jsonb;
  new_slot jsonb;
  slot_index integer;
  slot_count integer;
  old_inventory jsonb;
  new_inventory jsonb;
  protected_inventory jsonb := '[]'::jsonb;
  old_item jsonb;
  new_item jsonb;
  protected_item jsonb;
  item_index integer;
  item_id text;
  maximum_item_charges integer;
  current_item_charges integer;
  legacy_bag_enabled boolean := false;
  old_companions jsonb;
  new_companions jsonb;
  protected_companions jsonb := '[]'::jsonb;
  old_companion jsonb;
  new_companion jsonb;
  protected_companion jsonb;
  companion_index integer;
  companion_id text;
  maximum_companion_hp integer;
  current_companion_hp integer;
  old_settings jsonb;
  new_settings jsonb;
  saved_layouts jsonb;
  requested_layouts jsonb;
  current_user_key text;
begin
  -- Service-role work and DM updates remain unrestricted.
  if auth.uid() is null or public.is_dm() then
    return new;
  end if;

  -- Only the DM may grant or revoke full-sheet player editing. Even while
  -- unlocked, the player cannot transfer ownership or change this switch.
  new.owner_id := old.owner_id;
  new.player_full_edit_enabled := old.player_full_edit_enabled;

  if old.owner_id = auth.uid() and old.player_full_edit_enabled then
    return new;
  end if;

  -- These top-level values are controlled by the DM.
  new.player_name := old.player_name;
  new.character_name := old.character_name;

  -- Preserve complete character-build sections from the saved DM version.
  new.data := jsonb_set(new.data, '{identity}', coalesce(old.data -> 'identity', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{abilities}', coalesce(old.data -> 'abilities', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{choices}', coalesce(old.data -> 'choices', '{}'::jsonb), true);
  new.data := jsonb_set(new.data, '{features}', coalesce(old.data -> 'features', '[]'::jsonb), true);
  new.data := jsonb_set(new.data, '{customFeatures}', coalesce(old.data -> 'customFeatures', '[]'::jsonb), true);
  new.data := jsonb_set(new.data, '{training}', coalesce(old.data -> 'training', '{}'::jsonb), true);
  -- Settings are protected, except that each player owns exactly their own
  -- saved card layout. They cannot replace the DM's settings or another
  -- person's layout entry. Omitting their entry performs Reset layout.
  old_settings := coalesce(old.data -> 'settings', '{"autoSpellSlots": true}'::jsonb);
  new_settings := coalesce(new.data -> 'settings', '{}'::jsonb);
  saved_layouts := case when jsonb_typeof(old_settings -> 'layouts') = 'object'
    then old_settings -> 'layouts' else '{}'::jsonb end;
  requested_layouts := case when jsonb_typeof(new_settings -> 'layouts') = 'object'
    then new_settings -> 'layouts' else '{}'::jsonb end;
  current_user_key := auth.uid()::text;
  if requested_layouts ? current_user_key then
    saved_layouts := jsonb_set(saved_layouts, array[current_user_key], requested_layouts -> current_user_key, true);
  else
    saved_layouts := saved_layouts - current_user_key;
  end if;
  old_settings := jsonb_set(old_settings, '{layouts}', saved_layouts, true);
  new.data := jsonb_set(new.data, '{settings}', old_settings, true);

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

  -- Weapon definitions remain DM-controlled. A player may only spend or
  -- restore the current charge count on weapons for which the DM enabled it.
  old_attacks := coalesce(old.data -> 'attacks', '[]'::jsonb);
  new_attacks := coalesce(new.data -> 'attacks', '[]'::jsonb);
  if jsonb_array_length(old_attacks) > 0 then
    for attack_index in 0..jsonb_array_length(old_attacks) - 1
    loop
      old_attack := coalesce(old_attacks -> attack_index, '{}'::jsonb);
      new_attack := coalesce(new_attacks -> attack_index, '{}'::jsonb);
      protected_attack := old_attack;

      if coalesce(old_attack ->> 'usesCharges', 'false') = 'true' then
        maximum_charges := case
          when jsonb_typeof(old_attack -> 'maxCharges') = 'number'
            then greatest(0, floor((old_attack ->> 'maxCharges')::numeric)::integer)
          else 0
        end;
        current_charges := case
          when jsonb_typeof(new_attack -> 'currentCharges') = 'number'
            then floor((new_attack ->> 'currentCharges')::numeric)::integer
          when jsonb_typeof(old_attack -> 'currentCharges') = 'number'
            then floor((old_attack ->> 'currentCharges')::numeric)::integer
          else 0
        end;
        current_charges := least(maximum_charges, greatest(0, current_charges));
        protected_attack := jsonb_set(protected_attack, '{currentCharges}', to_jsonb(current_charges), true);
      end if;

      protected_attacks := protected_attacks || jsonb_build_array(protected_attack);
    end loop;
  end if;
  new.data := jsonb_set(new.data, '{attacks}', protected_attacks, true);

  -- Life & Legend is shared, but DM-authored entries cannot be removed or
  -- rewritten by a player. Players control only entries authored by themselves.
  old_bio := case when jsonb_typeof(old.data -> 'bioEntries') = 'array'
    then old.data -> 'bioEntries' else '[]'::jsonb end;
  new_bio := case when jsonb_typeof(new.data -> 'bioEntries') = 'array'
    then new.data -> 'bioEntries' else '[]'::jsonb end;
  select coalesce(display_name, 'Player') into player_display_name
  from public.profiles where id = auth.uid();
  player_display_name := coalesce(player_display_name, 'Player');

  if jsonb_array_length(old_bio) > 0 then
    for bio_index in 0..jsonb_array_length(old_bio) - 1
    loop
      bio_entry := old_bio -> bio_index;
      if coalesce(bio_entry ->> 'authorRole', 'player') = 'dm'
         or coalesce(bio_entry ->> 'authorId', '') <> auth.uid()::text then
        protected_bio := protected_bio || jsonb_build_array(bio_entry);
      end if;
    end loop;
  end if;

  if jsonb_array_length(new_bio) > 0 then
    for bio_index in 0..jsonb_array_length(new_bio) - 1
    loop
      bio_entry := new_bio -> bio_index;
      if coalesce(bio_entry ->> 'authorRole', 'player') = 'player'
         and coalesce(bio_entry ->> 'authorId', auth.uid()::text) = auth.uid()::text
         and nullif(trim(coalesce(bio_entry ->> 'text', '')), '') is not null then
        protected_bio := protected_bio || jsonb_build_array(jsonb_build_object(
          'id', coalesce(nullif(bio_entry ->> 'id', ''), gen_random_uuid()::text),
          'text', left(bio_entry ->> 'text', 10000),
          'authorId', auth.uid()::text,
          'authorName', player_display_name,
          'authorRole', 'player',
          'createdAt', coalesce(nullif(bio_entry ->> 'createdAt', ''), now()::text)
        ));
      end if;
    end loop;
  end if;
  new.data := jsonb_set(new.data, '{bioEntries}', protected_bio, true);

  -- Inventory remains player-editable, including quantities, locations, notes,
  -- weights, and live charges. Fixed and random effect definitions created by the DM are
  -- protected, and enchanted items cannot be deleted by a player.
  old_inventory := case when jsonb_typeof(old.data -> 'inventory') = 'array'
    then old.data -> 'inventory' else '[]'::jsonb end;
  new_inventory := case when jsonb_typeof(new.data -> 'inventory') = 'array'
    then new.data -> 'inventory' else '[]'::jsonb end;

  if jsonb_array_length(new_inventory) > 0 then
    for item_index in 0..jsonb_array_length(new_inventory) - 1
    loop
      new_item := coalesce(new_inventory -> item_index, '{}'::jsonb);
      item_id := coalesce(nullif(new_item ->> 'id', ''), gen_random_uuid()::text);
      new_item := jsonb_set(new_item, '{id}', to_jsonb(item_id), true);
      old_item := null;
      select value into old_item
      from jsonb_array_elements(old_inventory)
      where value ->> 'id' = item_id
      limit 1;

      if old_item is null then
        -- A player may add an ordinary item, but cannot create magical rules.
        protected_item := new_item
          - array['effectEnabled', 'effectMode', 'fixedEffectName', 'fixedEffectDescription', 'effectDie', 'effectRows', 'effectSpend', 'maxCharges', 'currentCharges', 'recharge', 'damageResistances', 'resistancesActive'];
        protected_item := protected_item || jsonb_build_object(
          'effectEnabled', false,
          'effectMode', 'random',
          'fixedEffectName', 'Use item',
          'fixedEffectDescription', '',
          'effectDie', 4,
          'effectRows', '[]'::jsonb,
          'effectSpend', 'none',
          'maxCharges', 0,
          'currentCharges', 0,
          'recharge', 'manual',
          'damageResistances', '[]'::jsonb,
          'resistancesActive', false
        );
      elsif coalesce(old_item ->> 'effectEnabled', 'false') = 'true' then
        protected_item := new_item;
        protected_item := jsonb_set(protected_item, '{effectEnabled}', 'true'::jsonb, true);
        protected_item := jsonb_set(protected_item, '{effectMode}', coalesce(old_item -> 'effectMode', '"random"'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{fixedEffectName}', coalesce(old_item -> 'fixedEffectName', '"Use item"'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{fixedEffectDescription}', coalesce(old_item -> 'fixedEffectDescription', '""'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{effectDie}', coalesce(old_item -> 'effectDie', '4'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{effectRows}', coalesce(old_item -> 'effectRows', '[]'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{effectSpend}', coalesce(old_item -> 'effectSpend', '"none"'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{maxCharges}', coalesce(old_item -> 'maxCharges', '0'::jsonb), true);
        protected_item := jsonb_set(protected_item, '{recharge}', coalesce(old_item -> 'recharge', '"manual"'::jsonb), true);

        maximum_item_charges := case
          when jsonb_typeof(old_item -> 'maxCharges') = 'number'
            then greatest(0, floor((old_item ->> 'maxCharges')::numeric)::integer)
          else 0
        end;
        current_item_charges := case
          when jsonb_typeof(new_item -> 'currentCharges') = 'number'
            then floor((new_item ->> 'currentCharges')::numeric)::integer
          when jsonb_typeof(old_item -> 'currentCharges') = 'number'
            then floor((old_item ->> 'currentCharges')::numeric)::integer
          else 0
        end;
        protected_item := jsonb_set(
          protected_item,
          '{currentCharges}',
          to_jsonb(least(maximum_item_charges, greatest(0, current_item_charges))),
          true
        );
      else
        -- Existing ordinary items stay ordinary when edited by a player.
        protected_item := new_item
          - array['effectEnabled', 'effectMode', 'fixedEffectName', 'fixedEffectDescription', 'effectDie', 'effectRows', 'effectSpend', 'maxCharges', 'currentCharges', 'recharge', 'damageResistances', 'resistancesActive'];
        protected_item := protected_item || jsonb_build_object(
          'effectEnabled', false,
          'effectMode', 'random',
          'fixedEffectName', 'Use item',
          'fixedEffectDescription', '',
          'effectDie', 4,
          'effectRows', '[]'::jsonb,
          'effectSpend', 'none',
          'maxCharges', 0,
          'currentCharges', 0,
          'recharge', 'manual',
          'damageResistances', '[]'::jsonb,
          'resistancesActive', false
        );
      end if;
      if old_item is not null and jsonb_typeof(old_item -> 'damageResistances') = 'array' then
        protected_item := jsonb_set(protected_item, '{damageResistances}', old_item -> 'damageResistances', true);
        protected_item := jsonb_set(protected_item, '{resistancesActive}',
          case when coalesce(new_item ->> 'resistancesActive', 'false') = 'true' then 'true'::jsonb else 'false'::jsonb end, true);
      end if;
      protected_inventory := protected_inventory || jsonb_build_array(protected_item);
    end loop;
  end if;

  if jsonb_array_length(old_inventory) > 0 then
    for item_index in 0..jsonb_array_length(old_inventory) - 1
    loop
      old_item := old_inventory -> item_index;
      item_id := old_item ->> 'id';
      if (coalesce(old_item ->> 'effectEnabled', 'false') = 'true'
          or (jsonb_typeof(old_item -> 'damageResistances') = 'array' and jsonb_array_length(old_item -> 'damageResistances') > 0))
         and not exists (
           select 1 from jsonb_array_elements(protected_inventory)
           where value ->> 'id' = item_id
         ) then
        protected_inventory := protected_inventory || jsonb_build_array(old_item);
      end if;
    end loop;
  end if;
  new.data := jsonb_set(new.data, '{inventory}', protected_inventory, true);

  -- Bag capacity and availability are DM-controlled. Players may still move
  -- ordinary inventory into and out of an enabled bag.
  select exists (
    select 1 from jsonb_array_elements(old_inventory)
    where jsonb_typeof(value) = 'string'
      and lower(trim(value #>> '{}')) = 'bag of holding'
  ) into legacy_bag_enabled;
  new.data := jsonb_set(
    new.data,
    '{bagOfHolding}',
    coalesce(
      old.data -> 'bagOfHolding',
      jsonb_build_object(
        'enabled', legacy_bag_enabled,
        'name', 'Bag of Holding',
        'maxWeight', 500,
        'maxVolume', 64,
        'exteriorWeight', 15
      )
    ),
    true
  );

  -- Companion definitions are DM-controlled. Players may update live HP,
  -- temporary HP, conditions, availability, and shared field notes.
  old_companions := case when jsonb_typeof(old.data -> 'companions') = 'array'
    then old.data -> 'companions' else '[]'::jsonb end;
  new_companions := case when jsonb_typeof(new.data -> 'companions') = 'array'
    then new.data -> 'companions' else '[]'::jsonb end;
  if jsonb_array_length(old_companions) > 0 then
    for companion_index in 0..jsonb_array_length(old_companions) - 1
    loop
      old_companion := coalesce(old_companions -> companion_index, '{}'::jsonb);
      companion_id := old_companion ->> 'id';
      new_companion := null;
      select value into new_companion
      from jsonb_array_elements(new_companions)
      where value ->> 'id' = companion_id
      limit 1;
      protected_companion := old_companion;

      if new_companion is not null then
        maximum_companion_hp := case
          when jsonb_typeof(old_companion -> 'maxHp') = 'number'
            then greatest(1, floor((old_companion ->> 'maxHp')::numeric)::integer)
          else 1
        end;
        current_companion_hp := case
          when jsonb_typeof(new_companion -> 'currentHp') = 'number'
            then floor((new_companion ->> 'currentHp')::numeric)::integer
          else 0
        end;
        protected_companion := jsonb_set(protected_companion, '{currentHp}', to_jsonb(least(maximum_companion_hp, greatest(0, current_companion_hp))), true);
        protected_companion := jsonb_set(protected_companion, '{tempHp}', coalesce(new_companion -> 'tempHp', '0'::jsonb), true);
        protected_companion := jsonb_set(protected_companion, '{conditions}', case when jsonb_typeof(new_companion -> 'conditions') = 'array' then new_companion -> 'conditions' else '[]'::jsonb end, true);
        protected_companion := jsonb_set(protected_companion, '{notes}', to_jsonb(left(coalesce(new_companion ->> 'notes', ''), 10000)), true);
        protected_companion := jsonb_set(protected_companion, '{active}', coalesce(new_companion -> 'active', 'true'::jsonb), true);
      end if;
      protected_companions := protected_companions || jsonb_build_array(protected_companion);
    end loop;
  end if;
  new.data := jsonb_set(new.data, '{companions}', protected_companions, true);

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

  -- Inspiration, current/temp HP, conditions, exhaustion, death saves, check
  -- roll modes, current weapon and item charges, ordinary inventory, companion
  -- live state, player-authored chronicle entries, expended slots, spells,
  -- notes, and that player's own saved sheet layout remain player-editable.
  return new;
end;
$$;

drop trigger if exists character_sheet_guard_build_fields on public.character_sheets;
create trigger character_sheet_guard_build_fields
  before update on public.character_sheets
  for each row execute procedure public.guard_character_sheet_build_fields();

revoke all on function public.guard_character_sheet_build_fields() from public;

commit;
