# Tandora calculations and gameplay update

This update was built against `tandoraworld-main (2).zip` and preserves the existing Digital Garden, Supabase schema, character data, and section-minimization system.

## Included in this phase

- Weapon damage now adds the appropriate ability modifier for newly selected standard melee, ranged, and finesse weapons. Existing custom or already-modified formulas are preserved, and the DM can select automatic, Strength, Dexterity, spellcasting, or no ability modifier plus an extra custom modifier.
- Proficiency bonus, initiative, passive Perception, and walking speed calculate from the character's current 2014 class, subclass, race, feats, abilities, proficiencies, and level. Each field has an individual DM-controlled automatic/manual switch.
- Inventory items and custom/homebrew features can supply switchable bonuses to AC, spell save DC, spell attacks, speed, initiative, passive Perception, weapon attacks, and weapon damage. Stored party-bag items and zero-quantity items do not apply their bonuses.
- Custom features can grant a spell once to the spellbook and identify whether it uses normal slots, Ki, or no resource. Automatic feature cards expose recognized named spell grants without duplicating the spell.
- The spellbook displays 2014 spells-known, cantrip, prepared-spell, or wizard-spellbook guidance for the current class and level. A DM can override the leveled-spells-known limit for known casters.
- Short Rest and Long Rest now live in Vitals. They recover the appropriate tracked class resources, Pact Magic, spell slots, HP, death saves, weapon/item charges, item spell slots, and companion spell slots according to their saved recharge settings.
- Spell cards can roll healing as well as damage. Custom spells have a dedicated healing formula, and catalog healing is inferred from its rules text where available.
- Physical-dice mode now uses one centered entry window that states what to roll. Multipart damage uses separate labeled entries, and submitted results go through the normal roll-history and sharing rules.
- The sheet-view control is now simply **Edit** or **Play**. Play mode hides setup controls and uses a normal cursor over locked information.

## Installation

1. Close or pause GitHub Desktop while copying files.
2. Extract the update ZIP directly over the real GitHub repository folder, normally `Documents\GitHub\tandoraworld`.
3. Allow Windows to replace the matching files.
4. Open GitHub Desktop, confirm the changed files, enter a summary such as `Add calculations and gameplay controls`, then choose **Commit to main** and **Push origin**.
5. Let Vercel deploy the new commit. No Supabase SQL or new environment variables are required for this phase.

Do not extract this update into the Desktop preload folder; that folder is only a temporary extraction location and is not the GitHub repository.

## Verification performed

- 50 focused player-portal tests pass.
- The Eleventy production site build completes.
- The compressed Sass/CSS build completes. The existing Sass `@import` deprecation notice remains a warning and does not stop deployment.
