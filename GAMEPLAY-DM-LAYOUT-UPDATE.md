# Tandora gameplay and DM layout update

This cumulative update contains the prior calculations/gameplay work plus the next table-play pass. It preserves existing Supabase character JSON and does not alter the public Digital Garden routes.

## Included

- **1.31 — Magical items:** item cards keep bonuses and spells visible together, remember open editors, and no longer collapse or jump when the quantity, weight, volume, or another field is changed.
- **1.4 — Class and subclass features:** automatic cards expose mechanical tags, applicable rolls and resource spending, toggleable live bonuses, and special controls such as Dark One's Blessing temporary HP. Resource-die pools can spend and roll in one action.
- **1.5 — Remembered movable layout and death state:** every sheet card except identity and Vitals can be moved and the arrangement is saved per signed-in person. Active Conditions and Death Saves pin in their table positions. Zero HP expands and highlights Death Saves, minimizes and freezes the other player controls, and three failures lock and grey the player sheet. The DM has a live override.
- **1.6 — Converted full-NPC privacy:** the DM can suppress every roll from a converted full NPC so it never reaches player popups or shared history.
- **15 — Player-visible roster:** the DM selects any combination of PCs, converted NPC sheets, and saved NPCs/monsters whose names, types, and portraits may appear to players. This grants no sheet access.
- **17 — Permanent choices:** Confirm turns a pending choice into a clean saved summary and updates its automatic feature. Change reopens the choice when authorized.
- **20 — Spell rolls:** all 398 catalog entries are audited. Every dice expression present in the source description becomes an appropriate damage, healing, temporary-HP, bonus, table, or effect control. Multi-part rolls remain separate and work with both Digital and Physical dice. A spell without a dice mechanic does not receive a made-up roll.

## Install

1. In Supabase, open **SQL Editor**, paste the updated `supabase/lock-character-build-fields.sql`, and run it again. This preserves the existing locks while allowing each player to save only their own sheet arrangement.
2. Still in SQL Editor, paste `supabase/public-campaign-roster.sql` and run it once. If Supabase displays the safety choice, use **Run and enable RLS**.
3. Close or pause GitHub Desktop while copying files.
4. Extract the update ZIP directly over the real repository, normally `Documents\GitHub\tandoraworld`, and allow Windows to replace matching files.
5. Open GitHub Desktop and review the changed files. Commit with a summary such as `Add gameplay layout and DM controls`, then choose **Push origin**.
6. Let Vercel deploy the commit. No new Vercel environment variables are needed.

Running both SQL files before deployment is recommended. Without the guard refresh, a player's layout works for that browser session but the old trigger restores the previous settings at save time. Without the roster SQL, the player-visible roster quietly remains hidden. The rest of the portal continues to work.

## Verification

- JavaScript syntax checks pass for the changed portal modules.
- All 54 focused player-portal tests pass.
- The spell audit found no catalog spell containing a dice expression without a generated roll control.
- The Eleventy production render and compressed Sass build complete. The existing Sass `@import` deprecation notice remains non-blocking.

The broader inherited Digital Garden suite also runs 452 of 455 tests successfully in this Windows verification environment. Its three unrelated pre-existing/environment-dependent failures are two UTC date expectations and one missing sample image; none touches the player portal or this update.
