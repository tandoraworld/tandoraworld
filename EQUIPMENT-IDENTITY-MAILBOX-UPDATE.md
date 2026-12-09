# Tandora Equipment, Identity & Mailbox Update

This pass keeps the public Digital Garden unchanged and extends only the authenticated `/players/` portal.

## What changed

- Items can grant DM-defined acid, cold, fire, force, lightning, poison, and other standard damage resistances. The player or DM controls whether a carried item's resistances are currently active.
- Inventory, the shared Bag of Holding, and the 2014 weapon catalogue each have a searchable pop-up browser.
- Weapons are linked across Inventory and Attacks. Adding a standard weapon from either catalogue adds both views, and removing it in DM/full-edit mode removes both views.
- Account settings now include five high-contrast themes, an editable display name, and a secure portrait upload.
- The DM can rename any player's portal display name from the campaign roster.
- A private mailbox supports player-to-DM and DM-to-player messages plus custom-item, custom-spell, and override requests. Players cannot message one another.
- Standard 2014 backgrounds show their feature, full rules reminder, proficiencies, tools/languages, and starting equipment; the DM can apply the listed training directly.
- Quick and full NPC representations are linked: full-sheet saves sync back to Bestiary, only quick builds use the active-creature roster, returning to Quick Build keeps the latest values, and deleting either linked representation deletes both.
- The redundant **Save now** button is gone. Live edits still save automatically; named versions remain in **Sheet saves**.

## Supabase steps

Before deploying the matching site files:

1. Open Supabase **SQL Editor**.
2. Run `supabase/portal-accounts-mailbox.sql` once. Choose **Run and enable RLS** if Supabase asks.
3. Rerun `supabase/lock-character-build-fields.sql` once so resistance definitions receive the updated DM protection.
4. Deploy the GitHub changes normally.

Both SQL files are safe to rerun and do not delete character sheets, inventory, Bestiary records, or mailbox messages.

## Quick checks after deployment

1. Open **Account**, choose a theme, update the name, optionally upload a portrait, and save.
2. Open **Mailbox** from a player and confirm the only recipient is the DM.
3. As DM, approve or decline a test request and rename a player from the campaign roster.
4. Add a Mace from **Browse weapons** and confirm it appears once in both Attacks and Inventory.
5. Configure a magic item with Fire resistance, activate it in Play mode, and confirm the active resistance appears in the Inventory summary.
6. Convert a quick NPC to a full sheet, edit and save it, then use **Quick build** to return it to Bestiary with the latest values.

## Verification performed

- Portal JavaScript syntax checks passed.
- New background-catalogue and NPC round-trip tests passed (4/4).
- Eleventy produced `/players/index.html` and Sass compiled successfully.
- The full inherited suite passed 459 of 462 tests. Its three pre-existing local-environment failures are one unavailable image fixture and two timezone-sensitive date expectations; no player-portal test failed.
