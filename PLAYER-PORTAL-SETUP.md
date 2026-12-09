# Tandora Player Portal Setup

The portal is built into the existing Eleventy site at `/players/`. The public Digital Garden routes and layouts are unchanged. Player data is protected by Supabase Auth and database row-level security (RLS), not by hiding the web page itself.

## 1. Create the free Supabase project

1. Create a project at Supabase.
2. Open **SQL Editor**, paste the contents of `supabase/player-portal.sql`, and run it once.
3. Paste the contents of `supabase/lock-character-build-fields.sql` into a new SQL query and run it once. This installs the server-side DM lock and the per-character full-edit permission.
4. Paste `supabase/character-sheet-snapshots.sql` into another query and run it once. This adds persistent named saves and version history.
5. Paste `supabase/shared-dice-feed.sql` into another query and run it once. This adds the private live campaign dice feed.
6. Paste `supabase/shared-party-bag.sql` into another query and run it once. This creates the one campaign-wide Bag of Holding without moving or exposing unrelated character data.
7. Paste `supabase/campaign-spellbook.sql` into another query and run it once. This adds the shared custom-spell catalog and DM approval controls.
8. Paste `supabase/shared-party-companions.sql` into another query and run it once. This securely shares only companions marked **With the party**, without exposing anyone else's full sheet.
9. Paste `supabase/dm-bestiary.sql` into another query and run it once. This creates the DM-only template catalog and editable creature roster.
10. Open `supabase/import-monster-manual-parts`. Paste and run each of the seven numbered SQL files in order, starting with `01-of-07` and ending with `07-of-07`. The smaller parts fit in Supabase's SQL Editor and together import all 456 entries from the supplied Monster Manual XML. Every part is safe to rerun and does not create player-visible data. The single large `supabase/import-monster-manual.sql` is retained only for direct database/command-line imports.
11. Paste `supabase/dm-table-controls-upgrade.sql` into a new query and run it once. It connects correctly attributed creature rolls, DM-controlled full NPC character sheets, private weapon-backlash details, and server-rolled private death saves. It is safe to rerun and does not alter existing sheet contents.
12. Paste `supabase/portal-accounts-mailbox.sql` into a new query and run it once. This adds editable portal usernames, five saved themes, secure character-portrait uploads, and private player↔DM mailbox messages and requests. Choose **Run and enable RLS** if the editor asks.
13. Rerun `supabase/lock-character-build-fields.sql` so item-granted resistance definitions receive the same DM protection as other magical-item rules.
14. In **Authentication → URL Configuration**, set the production site URL and add `https://YOUR-DOMAIN/players/` as an allowed redirect URL. Add the local URL too when developing locally.

For an existing Tandora portal, run `supabase/dm-table-controls-upgrade.sql` before deploying this update. If the Bestiary itself is not installed yet, run `supabase/dm-bestiary.sql` and the seven numbered Monster Manual import files first. All are safe to rerun. None deletes or replaces a character sheet.

To recover Creaigh's original spellbook, run `supabase/restore-creaigh-original-spellbook.sql` after the snapshot schema. It creates a protected **Original Obsidian spellbook** baseline, saves the current full sheet first, and adds only missing original spells. It does not remove newer spells or alter HP, weapons, notes, features, or any other field.

## 2. Create private accounts

In **Authentication → Users**, use **Add user** to create one account for the DM and one for each player. Disable public sign-ups in **Authentication → Providers → Email** if the project does not need them elsewhere. The portal itself never offers registration.

After creating the accounts:

1. Edit the placeholder emails in `supabase/setup-accounts.sql`.
2. Run that file in the SQL Editor to promote the DM account and name the first player.
3. Edit the player email in `supabase/seed-creaigh.sql` and run it to import Creaigh's existing sheet.

For additional players, sign in as the DM. Every player account appears in the campaign roster; selecting **Create character sheet** creates an empty private sheet for that player.

For a repeatable copy/paste method, open `supabase/add-player-template.sql`. Create the player's Authentication user first, change only the email, player name, and character name at the top of that file, and run it. The script is safe to rerun and will never overwrite an existing sheet.

## 3. Connect Vercel

Copy these values from **Supabase → Project Settings → API** into **Vercel → Project → Settings → Environment Variables**:

- `SUPABASE_URL`: the project URL
- `SUPABASE_ANON_KEY`: the public anonymous key (sometimes labeled the publishable key)

Add them for Production, Preview, and Development as appropriate, then redeploy.

Never add the Supabase `service_role` or secret key to Vercel or this repository. The browser intentionally uses only the public key; RLS enforces which rows each signed-in user may read or change.

## What each role can do

- **Player:** sign in, view and update only their assigned character sheet. Protected build fields remain locked unless the DM temporarily enables full-sheet editing for that character. Players cannot query, open, or read Bestiary/NPC records.
- **DM/admin:** view and update every character sheet, create a sheet for any player account, and use the private Bestiary & NPC workspace.
- **Signed-out visitor:** cannot read profiles or character data.

Live changes save automatically and are broadcast to another open authorized view of the same sheet. Named manual versions are created and managed from **Sheet saves**.

## Private death saves

The DM can open a character, switch the sheet to **Edit**, expand **DM: private save settings**, and enable **Use private digital death saves**. Enter a success phrase and a failure phrase for that character, such as “Long live the Black Pearl” and “Dead men tell no tales.” The optional **Let the rolling player privately see their d20 and outcome** checkbox controls whether that character sees only the phrase or sees their own roll, outcome, and phrase together. Save the sheet normally.

While this mode is enabled, the player presses **Roll your secret death save** on their own character sheet. Supabase generates the d20 securely in response to that player's click. Depending on the DM-controlled option, that player privately receives either only the selected atmospheric phrase or their d20, outcome, and phrase. Neither their identity, roll, nor phrase is broadcast to the party dice feed or any other player. The DM may also open that character and choose **Roll secretly for [character]** to make the save on the player's behalf.

The DM receives the character name, raw d20, success or failure, natural 1/20 effect, time, and cumulative secret tally in **Secret saves** at the top of the portal. A natural 1 records two failures, and a natural 20 resolves the sequence as three successes and tells the DM to restore 1 HP.

After three successes, three failures, or a natural 20, further rolls are locked until the DM chooses **Reset secret tally** on that character or clears the sequence from the DM ledger. The ledger is protected by Supabase RLS: players cannot select its rows even by making a direct database request. This feature requires the latest `supabase/dm-table-controls-upgrade.sql`.

## DM Bestiary & NPCs

The dashboard's **Bestiary & NPCs** button is rendered only for the DM. This is backed by database Row Level Security as well as the hidden interface: an authenticated player receives no rows from either `bestiary_templates` or `dm_creatures`, even if they manually attempt a database request.

**Monster Manual** contains the 456 templates converted from the supplied XML. Search by name, creature type, challenge rating, trait, or action, then choose **Create monster** or **Create as NPC** to make a separate editable copy. Rerunning the import refreshes the source templates without overwriting any customized creature already in the DM roster.

**Quick build** creates a compact but fully customizable NPC or monster with identity, AC, live/current/temporary HP, speed, initiative, proficiency, passive Perception, all six abilities, conditions, actions, attack and damage dice, and private notes. A quick build can be expanded permanently into a full sheet at any time.

**Full sheet** adds complete Monster Manual-style fields: size, type, alignment, CR, hit-dice formula, saves, skills, vulnerabilities, resistances, immunities, senses, languages, traits, actions, bonus actions, reactions, legendary actions, lair actions, spell list and slots, description, equipment, and private notes. Full NPC sheets also include optional race, subrace, class, subclass, level, and background fields. Inside Spellcasting, **Browse Tandora’s full spellbook** searches all 398 complete records by name, effect, level, or class, displays casting details and the full description, and adds the chosen spell directly to that saved NPC or monster. Existing pasted spell lists remain editable and are never replaced.

Saved NPCs and monsters open in **Play mode** by default. This is the table-ready view: live HP and temporary HP, conditions, attacks, damage, saves, checks, features, spells, charge pools, and private notes are available without surrounding every value with editing fields. **Edit sheet** opens the complete builder, and **Done editing** returns to Play mode after saving.

The Monster Manual descriptions already contain each creature's real “to hit” bonus and damage dice. The portal now derives those roll fields automatically whenever the separately imported fields are blank. Multi-part hit damage is combined into the digital damage roll, saving-throw actions such as breath weapons receive their damage button, and manually entered replacements remain authoritative. **Autofill rolls from description** can restore the derived values after editing a description.

Every attack, action, bonus action, reaction, legendary action, and lair action has an optional collapsed **Charges** builder. Enabling it adds maximum/current charges, cost per use, recharge text, and wrapped notes. Play mode provides spend and restore controls and disables the action's roll buttons when its configured charge cost is unavailable. Ordinary actions show no charge interface.

Check **Show in active roster** on any saved creature to place it in the DM-only **Active NPCs & Monsters** panel on the main player-portal page. Selecting a card opens an inline table controller—without a popup—with HP, conditions, attacks, checks, saves, and custom dice. **Open full sheet** remains available when the complete Play view is useful. Unchecking it removes only the active-roster card; the saved creature remains safely available in Bestiary & NPCs.

Creature rolls are verified against the selected Bestiary record, so a shared result is labeled with the NPC or monster that actually rolled rather than whichever player sheet the DM last viewed. In **Roll history**, each browser has its own **Show NPC & monster rolls** switch. Turning it off filters creature entries without deleting them or changing live roll sharing.

Every saved NPC has **Create full character sheet** in Play and Edit modes. This creates a linked DM-controlled sheet with the complete player-sheet interface and carries over identity, abilities, HP, defenses, conditions, actions, spells, features, description, and notes. While linked, the Bestiary source no longer appears in the quick active roster and full-sheet changes sync back to it. **Quick build** on the campaign-roster card returns the latest values to Bestiary and removes only the full-sheet view. Running conversion again opens the existing converted sheet instead of duplicating it.

A converted full sheet has an **×** delete control on its campaign-roster card. Deleting either linked representation deletes the NPC from both places, preventing an orphaned roster card.

Creature HP and conditions remain live between sessions. Every saved creature and Monster Manual template has a prominent **Dice & rolls** desk with initiative, all six ability checks and saving throws, trained skills, attacks, normal and critical damage, hit dice, d4 through d100 shortcuts, and a multi-dice formula builder. It follows the portal's normal/advantage/disadvantage and Digital/Physical behavior, identifies the NPC or monster by name, and records results in the same Roll History as player rolls. Creature rolls remain private to the DM by default; **Share digital results with players** may be enabled on an individual saved creature.

## Sheet saves and recovery

**Sheet saves** in the dashboard stores persistent versions in Supabase. A player or DM can:

- create any number of named full-sheet saves;
- use **Update this save** to overwrite a chosen save with the sheet's current state;
- use **Recover missing spells** to merge only spells absent from the current spellbook;
- use **Restore full sheet** to make a saved version current; and
- delete their own saves, while the DM may manage every non-protected save.

The portal automatically creates a full **Safety save** immediately before every spell recovery or full restore. Original baselines are protected from editing and deletion. Player restores remain subject to the database's DM locks while full-sheet editing is disabled.

Permanent character-building fields are normally DM-controlled in both the interface and the database: identity and level, base vitals, maximum HP, ability scores, skill and saving-throw proficiencies, attack definitions, class/race choices, background, feats, tools, languages, armor/weapon training, custom features, companion definitions, magical-item effect definitions, automatic-slot settings, and spell-slot maximums. In the DM roster, **Allow this player to edit the full character sheet** grants that one character's owner temporary access to those same build controls. It does not make the player a DM, expose another character, permit campaign administration, or let the player change the permission switch. Turning it off immediately restores the normal locks. Players always retain live control of current/temp HP, Inspiration, conditions and exhaustion, death saves, Normal/ADV/DIS settings, rolls, current charges on charge-enabled weapons and items, ordinary inventory, companion live state, expended spell slots, spells, notes, and their own Life & Legend entries.

The top-bar **Sheet view** switch changes every player-style character or converted full NPC sheet between a clean **Play** view and **Edit** view. Play mode preserves live HP, attacks, spell casting, item use, conditions, and dice controls while hiding character-building machinery. The preference is remembered per signed-in user. For the DM, the last selected player or converted NPC sheet is also remembered across refreshes and reconnects instead of returning to the first alphabetical character.

Magical inventory items can independently enable fixed actions, random tables, Heads/Tails coin flips with optional backlash on either face, or item spellcasting. Item spellcasting supports built-in spell slots, stored spells with a configurable spell-level capacity, or both at once. Built-in spells spend the item's own slots; stored spells leave the item when cast. These resources remain separate from the character's normal class spell slots and are restored by the long-rest control where appropriate.

Companions and familiars now support structured attack and damage rolls, editable inventory, and optional spellcasting that is disabled by default. Enabling spellcasting adds a catalog-backed spell list, casting ability, attack bonus, save DC, and independent slots. Shared companions expose their combat actions and expanded reference information to the party without exposing DM-only builders.

The **Conditions** card provides all standard 2014 conditions as a searchable-at-a-glance checklist, including concise reminders of what each condition does. Active conditions become removable chips, custom campaign statuses can be added, and Exhaustion is tracked separately from level 0 through 6 with its cumulative effect displayed.

The Skills card includes all 18 standard skills. The DM may set None, Proficient, or Expertise; both DM and player may choose Normal, ADV, or DIS and roll from the sheet. Saving throws use the same controls with DM-set proficiency. Check modifiers use the saved ability score and proficiency bonus. Each of the six ability cards also has a **Check** control for a direct STR, DEX, CON, INT, WIS, or CHA ability check; these rolls respect the user's physical/digital dice preference and appear in roll history.

The **Background & Training** builder provides standard 2014 background, feat, tool, language, armor, and weapon options while retaining a custom-entry field for setting-specific or homebrew choices. Choosing a feat shows its source, prerequisites, and every mechanical benefit before the DM adds it. Selected feats remain compact, expandable reference cards so players can reopen the full details at any time; other training choices retain their hover/focus descriptions. The DM can use **Edit choices** whenever something needs to be added, removed, or changed; empty sections keep their chooser visible automatically.

**Life & Legend** is the shared character chronicle below Background & Training. DM entries appear as **Chronicler's Note** and cannot be edited or deleted by a player. Player entries appear as **In Their Own Words** and may be deleted by that player or by the DM. The server-side guard enforces that ownership even if someone bypasses the page controls.

The spellbook supports cantrips, leveled spells, upcasting, automatic slot expenditure, a visible spells-known count, and a long-rest control that restores every spell slot. It reuses the 398 complete records in Tandora's Obsidian 2014/legacy spell database, including school, casting time, components and material details, range, duration, concentration/ritual status, class lists, saves or spell attacks, full description, and higher-level text. **Browse all spells** opens a searchable compendium with level, class, and school filters so a player or DM can read the complete entry before adding it. Existing name-and-level-only spells are enriched automatically when their names match the catalog. Imported legacy entries beginning with `Spell:` are converted into spellbook entries automatically.

Selecting a supported 2014 **Cleric Domain** replaces the vague Domain Spells reminder with the complete level-by-level domain list. As the DM raises the Cleric's level, every newly unlocked domain spell is copied into the character's spellbook with its full catalog details and labeled **Always prepared**. Those spells cannot be removed while that domain grants them and do not count against the character's ordinary prepared choices. Changing domain or class removes only spells the portal itself auto-added; a spell the DM or player had already chosen is preserved.

**Add from catalog** accepts an exact spell name from the suggestion list and copies its complete record into the character sheet. **Create a custom spell** exposes fillable fields for the same information, including damage dice, damage type, and successful-save behavior. Custom spell cards retain an expandable editor, while standard catalog details remain stable and readable. A saved custom spell also enters the campaign spellbook. Everyone can read it there immediately, but it is greyed out and cannot be selected until the DM checks **Party may select this spell**. Editing an approved custom spell returns it to pending review.

Spell attacks, saving-throw DC reminders, and damage rolls stay inside each Spellbook card. Standard spell damage is inferred from Tandora's complete descriptions, cantrip damage follows the character's level where the spell specifies 5th/11th/17th-level scaling, and ordinary higher-slot damage is increased where the spell specifies a per-slot damage die. Complex spells continue to display their full rules text beside the roll controls.

The **Attacks & Weapons** card stores weapon name, attack bonus, damage dice, damage type, a separate range field, and full-width wrapping notes. Entering an exact standard weapon name (such as **Mace**) fills the editable defaults from Tandora's Obsidian weapon database: damage die, damage type, range, category, and properties. The DM may immediately overwrite any of those values for magic, variant, or homebrew weapons. Attack and Damage controls roll locally on the current screen; a digital natural 20 primes the next damage roll to roll the damage dice twice while adding the modifier once, and **Critical damage** remains available for physical dice or expanded critical ranges. A natural 1 attack is labeled as an automatic miss. The editable weapon information remains saved with the rest of the character sheet.

For new attacks, the portal calculates the attack bonus from weapon style: Strength for melee, Dexterity for ranged, the better of Strength or Dexterity for finesse, or the class spellcasting ability for spell attacks. The DM can choose whether proficiency applies and add a separate homebrew bonus. **Custom / manual total** remains available, and every previously saved attack starts in that mode so an update never silently changes an existing number.

Each attack can have optional **on-hit effects**. The DM may give an effect a secondary damage roll and type, a saving throw ability and DC, success/failure damage behavior, a condition or other outcome, a duration, and additional instructions. Nothing is displayed for ordinary weapons that have no on-hit effect. During play, the Failed save / Passed save controls resolve the configured digital damage or show physical-dice instructions according to the user's dice mode.

The DM may enable **Track charges for this weapon** on an individual attack. Weapons without that option remain unchanged and show no charge interface to players. A charge-enabled weapon stores its maximum, current count, recharge rule, and a full wrapping homebrew reminder beneath the charge controls. Players and the DM can spend or restore one charge at a time. Weapons configured to refill on a long rest are restored by the portal's **Long rest** button; manual or dawn-based recharge rules remain under player/DM control.

Charged weapons may also expose a **Confirm hit +1** control and any number of DM-configured release actions. Each release has its own charge cost, optional primary damage, damage type, and wrapped notes, so a release may also be utility-only. An optional generic secondary section can represent arcs, nearby targets, bursts, or any other separately rolled damage without assuming that every charged weapon uses Twinstream-style arcs. A release is disabled until enough charges are stored and spends the correct number automatically.

Every release may also have an optional **backlash or risk**. In addition to a saving throw, self-damage, and success/failure consequences, the DM can enter any dice expression—such as `1d6`—and build any number of result rows using exact results (`1`), ranges (`2-3`), comma lists (`4,5`), or open-ended values (`6+`). **Ask the DM** supports intentionally unresolved table results. **Keep the backlash details and result table visible only to the DM** moves those details into a separate RLS-protected database table; the player's sheet receives only the roll prompt and “ask the DM,” not the secret outcome text. Digital mode resolves the configured roll automatically, while physical mode gives complete dice instructions.

## Inventory, loot, and companions

Inventory is quantity-based and shared live. Players and the DM may add ordinary items, change quantities, move items, record per-item weight or volume, and write wrapping notes. Quick **− / +** controls make it easy to spend potions, ammunition, coins, and other consumables during play. Existing one-line inventory is upgraded automatically and remains intact.

**Browse inventory** and **Open party bag** provide full-screen, searchable equipment views, while **Browse weapons** shows damage, range, type, and properties before adding a standard weapon. A weapon is one linked record displayed in both Inventory and Attacks: adding it from either catalogue creates both views, and the DM can remove it from either editable section without leaving a duplicate behind.

Magical items may grant one or more damage resistances. The DM selects the protected resistance types; while the item is carried and available, the player or DM can turn those resistances on and off from the finished item card. An item stored in the shared bag cannot provide its wearer benefits until it is carried again.

The **Account** panel lets every signed-in person change their portal display name, upload a character portrait, and choose among Tandora Gold, Moonlit Blue, Verdant, Ember, and Amethyst. The DM also has a Rename control on each player’s campaign card. All five themes use high-contrast text and controls and are saved to the account.

**Mailbox** is private between one player and the DM; players cannot address one another. Ordinary notes and custom-item, custom-spell, or override requests share the same inbox. The DM can approve, decline, or close requests, and unread mail updates live. Run `supabase/portal-accounts-mailbox.sql` before using it.

The DM can turn on an optional **special effect** for any individual loot item. Its effect type may be **Fixed action · no roll**, **Random roll table**, or **Fixed + random**. This means a wand, lantern, key, or homebrew device can simply spend a charge and apply its written effect without pretending that a die roll is required. Random items may use a configurable d4, d6, d8, d10, d12, d20, or d100 table with named result ranges and complete descriptions. Either action can spend nothing, one item, or one charge; charged items may recharge manually or on a long rest. Players see only the finished use controls and rules, while the database protects the DM-authored definitions. The inventory preset menu includes Creaigh's **Tankard of the Last Call** with its complete d4 table and one-per-long-rest charge already configured; ordinary items remain the default.

The campaign has one **Shared Bag of Holding** using the standard 2014 limits: 500 lb of contents, 64 cubic feet of volume, and 15 lb exterior weight. The DM assigns its current carrier, and that exterior weight is included in the carrier's personal carried total. Every inventory item has a **Shared Bag of Holding** location. Selecting it does not transfer ownership or remove the item from its character: Arshes's Flying Carpet, for example, remains visible and editable in Arshes's inventory while also appearing in the shared party-bag list. All signed-in players may see the shared contents, weights, volumes, notes, owners, and completed magical-effect descriptions; unrelated sheet data remains private. The shared panel aggregates capacity across every character and updates live with a mobile-safe polling fallback.

**Companions & Familiars** supports multiple persistent companion cards. The DM defines the stat block, abilities, attacks, traits, senses, and description. Players and the DM may manage current and temporary HP, conditions, party availability, and shared notes. A **Cat familiar** preset is included with Donus as the starter name; it may be renamed or adjusted for any character. When **With the party** is checked, that companion also appears as a read-only **Party Companions** card on every signed-in player's screen and updates live. Each player gets a personal Hide/Show button for that party panel; it appears only while at least one shared companion exists.

Every signed-in person has an independent **Digital / Physical dice** preference in the dashboard bar. Digital mode generates results on screen. Physical mode changes roll buttons into dice instructions while resource-changing actions still expend spell slots or weapon charges correctly. The preference is saved in that person's browser and does not alter the character sheet.

**Quick Dice** in the dashboard is a general-purpose combination roller for healing potions, homebrew effects, encounter tables, and other rolls that do not belong to an attack or spell. It accepts combinations such as `2d4 + 2`, `3d6 + 1d8`, and `1d100`, and includes one-click common dice and healing-potion presets. Digital results use the same named, shared campaign notifications and history as every other roll; Physical mode gives the exact dice instruction instead.

The player-controlled **Guide** toggle opens a compact new-player helper. Choosing **Make an attack**, **Cast a spell**, **Make a skill check**, **Change HP**, or **Use an item** scrolls to and highlights the relevant card with a one-sentence reminder. The preference is personal to that browser. The portal also uses a denser laptop layout at common 1366px and short-screen sizes while retaining the existing mobile single-column layout.

Digital dice results stack on screen for at least ten seconds and broadcast live to every signed-in player and DM. Each notice and **Roll history** entry identifies the character who rolled. Natural 20 and natural 1 attacks, skill checks, saving throws, and ability checks receive distinct gold/red styling. Attack rolls apply their automatic hit/miss rules; checks keep their calculated total and leave the narrative outcome to the DM. The shared ledger retains the campaign's newest 100 digital results, and only the DM can clear it. A lightweight three-second safety sync catches events missed when a phone or background browser pauses its live connection, and returning to the portal triggers an immediate catch-up. Physical-dice instructions remain private to the roller because they are prompts rather than verified results. If the shared-feed database upgrade is unavailable, the portal falls back to browser-only history instead of breaking dice rolls.

## Automatic 2014 character rules

The portal reuses Tandora's D&D 5e 2014/legacy feature catalog. Choose **Race** and **Class** at the top of the sheet; their linked **Subrace** and **Subclass** dropdowns then show only relevant options, including the catalog's official, setting, and campaign entries. Matching racial, class, and subclass features appear automatically with short rules reminders and source labels. These derived features are not copied into Supabase, so changing level or identity updates them immediately without overwriting imported notes.

For 2014 PHB Dragonborn, the Subrace dropdown includes all ten ancestry colors. Each option supplies the matching acid/cold/fire/lightning/poison resistance, line or cone shape, Dexterity or Constitution save, and 2d6/3d6/4d6/5d6 breath progression. A previously saved `draconic_ancestry` color is migrated into the corresponding dropdown choice when possible.

When an available feature requires a selection, the portal creates a matching field under **Character choices**. Entries such as Favored Enemy, favored terrain, Fighting Style, Pact Boon, Metamagic, and subclass choices are saved with the character and inserted directly into the automatic feature reminder. Multiple selections can be entered as a comma-separated list. Recognized options—such as Archery, Dueling, Pact of the Tome, Quickened Spell, and Hunter choices—also show concise descriptions of what the selected option does. Every automatic feature has a useful baseline reminder even when no choice has been entered yet.

Spell-slot maximums are calculated automatically for full casters, artificers, paladins, rangers, Eldritch Knights, Arcane Tricksters, and Warlock Pact Magic. Expended-slot counts remain live and editable. Turn off **Auto-calculate from class and level** to use manual maximums for homebrew or an unsupported class.

The portal also derives relevant **Class Resources** from class, subclass, level, proficiency bonus, and ability scores. This includes pools such as Bardic Inspiration, Ki, Sorcery Points, Rage, Wild Shape, Channel Divinity, Lay on Hands, Action Surge, superiority dice, and supported subclass-specific resources. Leveled spells on a Monk sheet automatically display and spend Ki instead of appearing unusable because the character has no spell slots; ordinary cantrips remain free. The portal suggests the 2014 cost—such as two Ki for Shadow Arts or spell level plus one for Four Elements—and the DM can open **Casting resource** on any individual spell to choose slots, Ki, free casting, or a custom Ki cost. Players spend and restore their current amount during play; the derived maximum changes automatically when the DM changes the character build. **Short rest** and **Long rest** restore only the resources whose 2014 rules call for that recovery, while partial recoveries such as the Sorcerer's level-20 feature are handled separately.

**Custom & Homebrew Features** is a DM-only structured builder. Each feature has a name, source/category, unlock level, uses, recharge rule, and a full multiline description. Finished entries populate as polished feature cards for the player. Existing one-line custom features are automatically preserved as starter cards the first time the updated sheet is saved. The rules engine intentionally uses 2014/legacy progression and does not mix in the 2024 revised rules.

## Calculations and gameplay controls

The top-bar switch now reads simply **Edit** or **Play**. Play preserves all table controls while hiding builders, and locked fields use a normal cursor rather than a prohibited symbol.

Proficiency bonus, initiative, passive Perception, and walking speed can update automatically from the 2014 character build. The speed calculation includes supported ancestry, class, subclass, and feat bonuses; features that depend on armor or another situational requirement may be overridden by the DM. Each automatic value has its own DM switch so a homebrew total can be entered without disabling the other calculations.

Standard weapons add Strength to melee damage, Dexterity to ranged damage, and the better modifier to finesse damage. The DM can choose another ability, remove the automatic modifier, or add a separate attack or damage bonus. Legacy formulas that already end in a numeric modifier are preserved without doubling it.

Inventory items and Custom & Homebrew Features can carry toggleable bonuses to AC, speed, initiative, passive Perception, weapon attack/damage, spell attack, or spell-save DC. Players may activate finished bonuses during play; only the DM defines their numbers. Multiple active sources stack, while an item at quantity zero or in the shared Bag of Holding does not affect its owner. Base character values are never overwritten by these temporary bonuses.

Custom features may grant catalog spells once and label each as slot-using, Ki-powered, or at-will, including whether it counts against spells known. Named spells found in supported automatic feature descriptions receive the same one-time add control. The spellbook reports the 2014 class/level known-spell limit or prepared capacity; always-prepared and excluded feature spells do not consume that limit, and a DM override remains available for homebrew known casters.

Short Rest and Long Rest are located in Vitals. They restore class pools, Pact Magic, weapon charges, item charges, and item spell slots according to each resource's saved recharge rule. A long rest additionally restores normal spell slots and HP, clears temporary HP and death-save marks, and restores companion/item magic already tagged for long-rest recovery.

Spell cards provide damage and healing rolls inferred from the full catalog descriptions, including applicable cantrip and higher-slot scaling. Custom spells have a separate healing-dice field.

Physical dice mode opens a centered result prompt instead of merely showing a transient instruction. Attacks and checks accept the natural d20 so modifiers and critical results remain automatic. Damage, healing, and multi-part charged releases use separately labeled result boxes, and submitted results follow the normal visibility and roll-history settings. The same prompt is used by player, companion, and Bestiary/NPC dice controls.

## Gameplay layout, death state, and DM visibility

Every signed-in player and the DM can arrange the movable sheet cards with the drag handle or the accessible arrow controls. The identity header and **At a glance** vitals remain fixed. Each person's arrangement is saved on that character sheet and returns on another browser after the sheet synchronizes. The DM may also rearrange the dashboard toolbar; that toolbar preference is personal to the DM's browser. **Reset layout** restores the defaults without changing character data.

Active **Conditions** return to their normal top position automatically. Active **Death Saves** pin above Conditions. At zero HP, Death Saves expands and highlights, the remaining gameplay cards minimize and freeze for the player, and Vitals, Death Saves, and Conditions remain usable. Three failed saves grey and lock the player's sheet. The DM can temporarily check **Override zero-HP sheet lock** while controlling the sheet; healing the character above zero removes the automatic lock.

Converted full NPC sheets have a DM-only **Keep every roll from this full NPC hidden from players** control. When enabled, those rolls remain usable and visible to the DM locally but are never published to player popups or shared roll history.

The DM dashboard includes **Player-visible campaign roster**. Its checkboxes independently choose which player characters, converted full NPC sheets, and saved Bestiary creatures appear to players, and its optional portrait field accepts an image URL for each entry. Players receive only the visible entry's name, kind, and portrait—not a link to or permission for its sheet. Install this pass by rerunning `supabase/lock-character-build-fields.sql` so each player can save only their own layout, then running `supabase/public-campaign-roster.sql` once. Choose **Run and enable RLS** if the editor asks.

Permanent choices in **Character choices** now use **Confirm choice**. Confirmation updates the corresponding automatic feature card and replaces the editor with a clean summary; **Change** reopens it for the DM or a player who currently has delegated full-sheet editing.

Automatic class and subclass feature cards expose relevant action, reaction, recharge, saving-throw, advantage, resistance, temporary-HP, and dice mechanics found in their rules. Tracked pools can be spent and rolled together where a feature uses resource dice. Toggleable feature bonuses are applied to the live derived totals only while active; permanent automatic bonuses remain applied. Dark One's Blessing includes its Warlock-level-plus-Charisma temporary-HP control.

Spell cards now extract every relevant dice expression from the complete spell description, in addition to their primary damage and healing buttons. Multi-part damage, secondary damage, healing, temporary HP, bonus dice, random tables, and other effect rolls stay inside the Spellbook. Digital mode rolls and reports the result; Physical mode opens the centered entry prompt with the exact dice instruction. Spells with no dice in their rules continue to show their attack, saving throw, cast, and description controls without an invented roll.

## Local verification

Create a local `.env` from `.env.example`, add the two public Supabase values, then run the normal project commands:

```sh
npm install
npm run dev
```

Open `http://localhost:8080/players/`. The `.env` file is ignored by Git and must not be committed.
