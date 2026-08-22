---
{"dg-publish":true,"permalink":"/tandora/tandora-codex/creaigh-1/","dg-note-properties":{"type":"PC","campaign":"Secrets of the Time Accord","player":"JP","race":"Dwarf","subrace":"Mountain Dwarf","class":"Druid","subclass":"Circle of the Moon","level":"6","ac":"16","max_hp":"51","current_hp":39,"temp_hp":"0","hp_change":0,"initiative":null,"passive_perception":"12","condition":"","spell_save_dc":null,"spellcast_mod":null,"speed":null,"death_successes":0,"death_failures":0,"death_roll":0,"strength":"10","dexterity":"8","constitution":"14","intelligence":"12","wisdom":"14","charisma":"14","skill_proficient":["Deception","Medicine","Nature","Religion","Sleight of Hand"],"skill_expert":null,"saves_proficient":["INT","WIS"],"weapon_proficiency_extra":["Battle Axe","Heavy Crossbow"],"weapons":["Heavy Crossbow","Battle Axe - Creaigh"],"spells":["Druidcraft","Mold Earth","Shillelagh","Speak with Animals","Animal Friendship","Cure Wounds","Entangle","Hold Person","Flaming Sphere","Spike Growth","Spiderclimb","Wither and Bloom","Lightning Bolt","Meld into Stone","Call Lightning","Tidalwave","Erupting Earth"],"spell_slots_used":[0,0,1,0,0,0,0,0,0]}}
---

![20260821_165030.jpg\|354](/img/user/Tandora/System/Photos/20260821_165030.jpg)

# Creaigh'n Erffbox

```meta-bind-button
label: "☠ APPLY"
hidden: true
id: "apply-death-save"
style: destructive
actions:
  - type: updateMetadata
    bindTarget: current_hp
    evaluate: true
    value: "getMetadata('death_roll') === 20 ? 1 : x"

  - type: updateMetadata
    bindTarget: death_successes
    evaluate: true
    value: "getMetadata('death_roll') === 20 ? 0 : Math.min(3, (x ?? 0) + ((getMetadata('death_roll') >= 10 && getMetadata('death_roll') <= 19) ? 1 : 0))"

  - type: updateMetadata
    bindTarget: death_failures
    evaluate: true
    value: "getMetadata('death_roll') === 20 ? 0 : Math.min(3, (x ?? 0) + (getMetadata('death_roll') === 1 ? 2 : ((getMetadata('death_roll') >= 2 && getMetadata('death_roll') <= 9) ? 1 : 0)))"

  - type: updateMetadata
    bindTarget: death_roll
    evaluate: false
    value: 0
```

**AC: `VIEW[{ac}]`
Max HP: `VIEW[{max_hp}]`
Current HP: `VIEW[{current_hp}]`
Temp HP: `VIEW[{temp_hp}]`
Proficiency Bonus:** +`VIEW[2 + floor(({level}-1)/4)]`
**Initiative:** `VIEW[floor(({dexterity}-10)/2)]`

# Health

```meta-bind-button
label: "⚔️ DAMAGE"
hidden: true
id: "apply-damage"
style: destructive
actions:
  - type: updateMetadata
    bindTarget: current_hp
    evaluate: true
    value: Math.max(0, x - getMetadata('hp_change'))
  - type: updateMetadata
    bindTarget: hp_change
    evaluate: false
    value: 0
```

```meta-bind-button
label: "❤️ HEAL"
hidden: true
id: "apply-healing"
style: primary
actions:
  - type: updateMetadata
    bindTarget: current_hp
    evaluate: true
    value: Math.min(getMetadata('max_hp'), x + getMetadata('hp_change'))
  - type: updateMetadata
    bindTarget: hp_change
    evaluate: false
    value: 0
```
**Amount:** `INPUT[number:hp_change]`

`BUTTON[apply-damage, apply-healing]`

## ☠ Death Saves

<p><span>♥ <strong>CONSCIOUS</strong><br>
<strong>Successes:</strong> ○ ○ ○<br>
<strong>Failures:</strong> ○ ○ ○</span></p>

**d20:** `INPUT[number:death_roll]` `BUTTON[apply-death-save,reset-death-saves]`

```meta-bind-button
label: "☠ APPLY"
hidden: true
id: "apply-death-save"
style: destructive
actions:
  - type: updateMetadata
    bindTarget: current_hp
    evaluate: true
    value: "getMetadata('death_roll') === 20 ? 1 : x"

  - type: updateMetadata
    bindTarget: death_successes
    evaluate: true
    value: "getMetadata('death_roll') === 20 ? 0 : Math.min(3, (x ?? 0) + ((getMetadata('death_roll') >= 10 && getMetadata('death_roll') <= 19) ? 1 : 0))"

  - type: updateMetadata
    bindTarget: death_failures
    evaluate: true
    value: "getMetadata('death_roll') === 20 ? 0 : Math.min(3, (x ?? 0) + (getMetadata('death_roll') === 1 ? 2 : ((getMetadata('death_roll') >= 2 && getMetadata('death_roll') <= 9) ? 1 : 0)))"

  - type: updateMetadata
    bindTarget: death_roll
    evaluate: false
    value: 0
```

```meta-bind-button
label: "↻ RESET"
hidden: true
id: "reset-death-saves"
style: default
actions:
  - type: updateMetadata
    bindTarget: death_successes
    evaluate: false
    value: 0
  - type: updateMetadata
    bindTarget: death_failures
    evaluate: false
    value: 0
  - type: updateMetadata
    bindTarget: death_roll
    evaluate: false
    value: 0
```
****

|             **STR**              |              **DEX**              |               **CON**                |               **INT**                |            **WIS**             |             **CHA**              |
| :------------------------------: | :-------------------------------: | :----------------------------------: | :----------------------------------: | :----------------------------: | :------------------------------: |
|      **`VIEW[{strength}]`**      |      **`VIEW[{dexterity}]`**      |      **`VIEW[{constitution}]`**      |      **`VIEW[{intelligence}]`**      |      **`VIEW[{wisdom}]`**      |      **`VIEW[{charisma}]`**      |
| `VIEW[floor(({strength}-10)/2)]` | `VIEW[floor(({dexterity}-10)/2)]` | `VIEW[floor(({constitution}-10)/2)]` | `VIEW[floor(({intelligence}-10)/2)]` | `VIEW[floor(({wisdom}-10)/2)]` | `VIEW[floor(({charisma}-10)/2)]` |
|                                  |                                   |                                      |                                      |                                |                                  |
## Skills

<div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Skill</span></th><th class="table-view-th"><span>Bonus</span></th><th class="table-view-th"><span>Skill</span></th><th class="table-view-th"><span>Bonus</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Acrobatics (DEX)</span></td><td><span>-1</span></td><td><span>● Medicine (WIS)</span></td><td><span>+5</span></td></tr><tr><td><span>Animal Handling (WIS)</span></td><td><span>+2</span></td><td><span>● Nature (INT)</span></td><td><span>+4</span></td></tr><tr><td><span>Arcana (INT)</span></td><td><span>+1</span></td><td><span>Perception (WIS)</span></td><td><span>+2</span></td></tr><tr><td><span>Athletics (STR)</span></td><td><span>+0</span></td><td><span>Performance (CHA)</span></td><td><span>+2</span></td></tr><tr><td><span>● Deception (CHA)</span></td><td><span>+5</span></td><td><span>Persuasion (CHA)</span></td><td><span>+2</span></td></tr><tr><td><span>History (INT)</span></td><td><span>+1</span></td><td><span>● Religion (INT)</span></td><td><span>+4</span></td></tr><tr><td><span>Insight (WIS)</span></td><td><span>+2</span></td><td><span>● Sleight of Hand (DEX)</span></td><td><span>+2</span></td></tr><tr><td><span>Intimidation (CHA)</span></td><td><span>+2</span></td><td><span>Stealth (DEX)</span></td><td><span>-1</span></td></tr><tr><td><span>Investigation (INT)</span></td><td><span>+1</span></td><td><span>Survival (WIS)</span></td><td><span>+2</span></td></tr></tbody></table></div>
◆=Expert ●=Proficient

## Saving Throws
<div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Save</span></th><th class="table-view-th"><span>Bonus</span></th><th class="table-view-th"><span>Save</span></th><th class="table-view-th"><span>Bonus</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>STR</span></td><td><span>+0</span></td><td><span>● INT</span></td><td><span>+4</span></td></tr><tr><td><span>DEX</span></td><td><span>-1</span></td><td><span>● WIS</span></td><td><span>+5</span></td></tr><tr><td><span>CON</span></td><td><span>+2</span></td><td><span>CHA</span></td><td><span>+2</span></td></tr></tbody></table></div>

Proficiencies:
Languages: 
# Combat

## Attacks

<div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Attack</span></th><th class="table-view-th"><span>To Hit</span></th><th class="table-view-th"><span>Damage</span></th><th class="table-view-th"><span>Notes</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Heavy Crossbow</span></td><td><span>+2</span></td><td><span>1d10-1 piercing</span></td><td><span>DEX · ● Prof · 100/400 ft.</span></td></tr><tr><td><span>Battle Axe - Creaigh</span></td><td><span>+3</span></td><td><span>1d12+4 slashing + 1d8 fire</span></td><td><span>STR · ● Prof · On hit: CON save DC 13 · Failure — The target ignites. · Ongoing — The target takes 1d6 fire damage at the start of each of its turns. · Ends — The target or an adjacent creature can use an action to extinguish the flames; full immersion also ends the effect.</span></td></tr></tbody></table></div>
## Spells

<div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Spellcasting Class</span></th><th class="table-view-th"><span>Ability</span></th><th class="table-view-th"><span>Mod</span></th><th class="table-view-th"><span>Attack</span></th><th class="table-view-th"><span>Save DC</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Druid</span></td><td><span>WIS</span></td><td><span>+2</span></td><td><span>+5</span></td><td>13</td></tr></tbody></table></div><p><span><strong>Spell Slots:</strong> <strong>1st:</strong> 4/4 · <strong>2nd:</strong> 3/3 · <strong>3rd:</strong> 2/3</span></p><div style="margin: 0.4em 0px 0.8em;"><button type="button" title="Restore HP, regular spell slots, and Pact Magic slots" style="margin-right: 0.35em;">Long Rest</button><button type="button" title="Restore all regular spell slots" style="margin-right: 0.35em;">Reset Spell Slots</button></div><h3><span>Cantrips</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Spell</span></th><th class="table-view-th"><span>Casting Time</span></th><th class="table-view-th"><span>Range</span></th><th class="table-view-th"><span>Components · Duration</span></th><th class="table-view-th"><span>Effect</span></th><th class="table-view-th"><span>Cast</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Druidcraft</span></td><td><span>1 action</span></td><td><span>30 feet</span></td><td><span>V, S · Instantaneous</span></td><td><span><details><summary>Druid · WIS</summary><br><em>Transmutation</em><br><br>Whispering to the spirits of nature, you create one of the following effects within range:
<ul>
<li dir="auto">
You create a tiny, harmless sensory effect that predicts what the weather will be at your location for the next 24 hours. The effect might manifest as a golden orb for clear skies, a cloud for rain, falling snowflakes for snow, and so on. This effect persists for 1 round.
</li>
<li dir="auto">
You instantly make a flower bloom, a seed pod open, or a leaf bud bloom.
</li>
<li dir="auto">
You create an instantenous, harmless sensory effect, such as falling leaves, a puff of wind, the sound of a small animal, or the faint order of skunk. The effect must fit in a 5-foot cube.
</li>
<li dir="auto">
You instantly light or snuff out a candle, a torch, or a small campfire.</li></ul></details>

</span></td><td><span>Cantrip — free</span></td></tr><tr><td><span>Mold Earth</span></td><td><span>1 action</span></td><td><span>30 feet</span></td><td><span>S · Instantaneous or 1 hour (see below)</span></td><td><span><details><summary>Druid · WIS</summary><br><em>Transmutation</em><br><br>* If you target an area of loose earth, you can instantaneously excavate it, move it along the ground, and deposit it up to 5 feet away. This movement doesn’t have enough force to cause damage.
<ul>
<li dir="auto">
You cause shapes, colors, or both to appear on the dirt or stone, spelling out words, creating images, or shaping patterns. The changes last for 1 hour.
</li>
<li dir="auto">
If the dirt or stone you target is on the ground, you cause it to become difficult terrain. Alternatively, you can cause the ground to become normal terrain if it is already difficult terrain. This change lasts for 1 hour.
</li>
</ul>
If you cast this spell multiple times, you can have no more than two of its non-instantaneous effects active at a time, and you can dismiss such an effect as an action.</details></span></td><td><span>Cantrip — free</span></td></tr><tr><td><span>Shillelagh</span></td><td><span>1 bonus action</span></td><td><span>Touch</span></td><td><span>V, S, M · 1 minute</span></td><td><span><details><summary>Druid · WIS</summary><br><em>Transmutation</em><br><br>The wood of a club or a quarterstaff you are holding is imbued with nature's power. For the duration, you can use your spellcasting ability instead of Strength for the attack and damage rolls of melee attacks using that weapon, and the weapon's damage die becomes a d8. The weapon also becomes magical, if it isn't already. The spell ends if you cast it again or if you let go of the weapon.<br><br><strong>Material:</strong> mistletoe, a shamrock leaf, and a club or quarterstaff</details></span></td><td><span>Cantrip — free</span></td></tr></tbody></table></div><h3><span>1st-Level Spells</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Spell</span></th><th class="table-view-th"><span>Casting Time</span></th><th class="table-view-th"><span>Range</span></th><th class="table-view-th"><span>Components · Duration</span></th><th class="table-view-th"><span>Effect</span></th><th class="table-view-th"><span>Cast</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Speak with Animals</span></td><td><span>1 action</span></td><td><span>Self</span></td><td><span>V, S · 10 minutes</span></td><td><span><details><summary>Ritual · Druid · WIS</summary><br><em>Divination</em><br><br>You gain the ability to comprehend and verbally communicate with beasts for the duration. The knowledge and awareness of many beasts is limited by their intelligence, but at a minimum, beasts can give you information about nearby locations and monsters, including whatever they can perceive or have perceived within the past day. You might be able to persuade a beast to perform a small favor for you, at the DM's discretion.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:1">1st (4 left)</option><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Speak with Animals and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Animal Friendship</span></td><td><span>1 action</span></td><td><span>30 feet</span></td><td><span>V, S, M · 24 hours</span></td><td><span><details><summary>WIS save DC 13 · Druid · WIS</summary><br><em>Enchantment</em><br><br>This spell lets you convince a beast that you mean it no harm. Choose a beast that you can see within range. It must see and hear you. If the beast's Intelligence is 4 or higher, the spell fails. Otherwise, the beast must succeed on a Wisdom saving throw or be charmed by you for the spell's duration. If you or one of your companions harms the target, the spell ends.<br><br><strong>Material:</strong> a morsel of food<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 2nd level or higher, you can affect one additional beast for each slot level above 1st.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:1">1st (4 left)</option><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Animal Friendship and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Cure Wounds</span></td><td><span>1 action</span></td><td><span>Touch</span></td><td><span>V, S · Instantaneous</span></td><td><span><details><summary>Druid · WIS</summary><br><em>Evocation</em><br><br>A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier. This spell has no effect on undead or constructs.<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 2nd level or higher, the healing increases by 1d8 for each slot level above 1st.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:1">1st (4 left)</option><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Cure Wounds and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Entangle</span></td><td><span>1 action</span></td><td><span>90 feet</span></td><td><span>V, S · Concentration, Concentration, up to 1 minute</span></td><td><span><details><summary>Concentration · STR save DC 13 · Druid · WIS</summary><br><em>Conjuration</em><br><br>Grasping weeds and vines sprout from the ground in a 20-foot square starting form a point within range. For the duration, these plants turn the ground in the area into difficult terrain.
A creature in the area when you cast the spell must succeed on a Strength saving throw or be restrained by the entangling plants until the spell ends. A creature restrained by the plants can use its action to make a Strength check against your spell save DC. On a success, it frees itself.
When the spell ends, the conjured plants wilt away.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:1">1st (4 left)</option><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Entangle and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr></tbody></table></div><h3><span>2nd-Level Spells</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Spell</span></th><th class="table-view-th"><span>Casting Time</span></th><th class="table-view-th"><span>Range</span></th><th class="table-view-th"><span>Components · Duration</span></th><th class="table-view-th"><span>Effect</span></th><th class="table-view-th"><span>Cast</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Hold Person</span></td><td><span>1 action</span></td><td><span>60 feet</span></td><td><span>V, S, M · Concentration, Concentration, up to 1 minute</span></td><td><span><details><summary>Ritual · Concentration · WIS save DC 13 · Druid · WIS</summary><br><em>Enchantment</em><br><br>Choose a humanoid that you can see within range. The target must succeed on a Wisdom saving throw or be paralyzed for the duration. At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the spell ends on the target.<br><br><strong>Material:</strong> a small, straight piece of iron<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 3rd level or higher, you can target one additional humanoid for each slot level above 2nd. The humanoids must be within 30 feet of each other when you target them.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Hold Person and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Flaming Sphere</span></td><td><span>1 action</span></td><td><span>60 feet</span></td><td><span>V, S, M · Concentration, Concentration, up to 1 minute</span></td><td><span><details><summary>Concentration · DEX save DC 13 · Druid · WIS</summary><br><em>Conjuration</em><br><br>A 5-foot-diameter sphere of fire appears in an unoccupied space of your choice within range and lasts for the duration. Any creature that ends its turn within 5 feet of the sphere must make a Dexterity saving throw. The creature takes 2d6 fire damage on a failed save, or half as much damage on a successful one.
As a bonus action, you can move the sphere up to 30 feet. If you ram the sphere into a creature, that creature must make the saving throw against the sphere's damage, and the sphere stops moving this turn.
When you move the sphere, you can direct it over barriers up to 5 feet tall and jump it across pits up to 10 feet wide. The sphere ignites flammable objects not being worn or carried, and it sheds bright light in a 20-foot radius and dim light for an additional 20 feet.<br><br><strong>Material:</strong> a bit of tallow, a pinch of brimstone, and a dusting of powdered iron<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d6 for each slot level above 2nd.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Flaming Sphere and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Spike Growth</span></td><td><span>1 action</span></td><td><span>150 feet</span></td><td><span>V, S, M · Concentration, Concentration, up to 10 minutes</span></td><td><span><details><summary>Concentration · Druid · WIS</summary><br><em>Transmutation</em><br><br>The ground in a 20-foot radius centered on a point within range twists and sprouts hard spikes and thorns. The area becomes difficult terrain for the duration. When a creature moves into or within the area, it takes 2d4 piercing damage for every 5 feet it travels.
The transformation of the ground is camouflaged to look natural. Any creature that can't see the area at the time the spell is cast must make a Wisdom (Perception) check against your spell save DC to recognize the terrain as hazardous before entering it.<br><br><strong>Material:</strong> seven sharp thorns or seven small twigs, each sharpened to a point</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Spike Growth and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Spider Climb</span></td><td><span>1 action</span></td><td><span>Touch</span></td><td><span>V, S, M · Concentration, Concentration, up to 1 hour</span></td><td><span><details><summary>Concentration · Druid · WIS</summary><br><em>Transmutation</em><br><br>Until the spell ends, one willing creature you touch gains the ability to move up, down, and across vertical surfaces and upside down along ceilings, while leaving its hands free. The target also gains a climbing speed equal to its walking speed.<br><br><strong>Material:</strong> a drop of bitumen and a spider</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Spider Climb and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Wither and Bloom</span></td><td><span>1 action</span></td><td><span>60 feet</span></td><td><span>V, S, M · Instantaneous</span></td><td><span><details><summary>CON save DC 13 · Druid · WIS</summary><br><em>Necromancy · Strixhaven: A Curriculum of Chaos</em><br><br>You invoke both death and life upon a 10-foot-radius sphere centered on a point within range. Each creature of your choice in that area must make a Constitution saving throw, taking 2d6 necrotic damage on a failed save, or half as much damage on a successful one. Nonmagical vegetation in that area withers. When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d6 for each slot above 2nd, and the number of Hit Dice that can be spent and added to the healing roll increases by one for each slot above 2nd.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:2">2nd (3 left)</option><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Wither and Bloom and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr></tbody></table></div><h3><span>3rd-Level Spells</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Spell</span></th><th class="table-view-th"><span>Casting Time</span></th><th class="table-view-th"><span>Range</span></th><th class="table-view-th"><span>Components · Duration</span></th><th class="table-view-th"><span>Effect</span></th><th class="table-view-th"><span>Cast</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Lightning Bolt</span></td><td><span>1 action</span></td><td><span>Self (100-foot line)</span></td><td><span>V, S, M · Instantaneous</span></td><td><span><details><summary>DEX save DC 13 · Druid · WIS</summary><br><em>Evocation</em><br><br>A stroke of lightning forming a line 100 feet long and 5 feet wide blasts out from you in a direction you choose. Each creature in the line must make a Dexterity saving throw. A creature takes 8d6 lightning damage on a failed save, or half as much damage on a successful one.
The lightning ignites flammable objects in the area that aren't being worn or carried.<br><br><strong>Material:</strong> a bit of fur and a rod of amber, crystal, or glass<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Lightning Bolt and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Meld into Stone</span></td><td><span>1 action</span></td><td><span>Touch</span></td><td><span>V, S · 8 hours</span></td><td><span><details><summary>Ritual · Druid · WIS</summary><br><em>Transmutation</em><br><br>You step into a stone object or surface large enough tofully contain your body, melding yourself and all the equipment you carry with the stone for the duration. Using your movement, you step into the stone at a point you can touch. Nothing of your presence remains visible or otherwise detectable by nonmagical senses.
While merged with the stone, you can’t see what occurs outside it, and any Wisdom (Perception) checks you make to hear sounds outside it are made with disadvantage. You remain aware of the passage of time and can cast spells on yourself while merged in the stone. You can use your movement to leave the stone where you entered it, which ends the spell. You otherwise can’t move.
Minor physical damage to the stone doesn’t harm you, but its partial destruction or a change in its shape (to the extent that you no longer fit w ithin it) expels you and deals 6d6 bludgeoning damage to you. The stone’s complete destruction (or transmutation into a different substance) expels you and deals 50 bludgeoning damage to you. If expelled, you fall prone in an unoccupied space closest to where you first entered.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Meld into Stone and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Call Lightning</span></td><td><span>1 action</span></td><td><span>120 feet</span></td><td><span>V, S · Concentration, Concentration, up to 10 minutes</span></td><td><span><details><summary>Concentration · DEX save DC 13 · Druid · WIS</summary><br><em>Conjuration</em><br><br>A storm cloud appears in the shape of a cylinder that is 10 feet tall with a 60-foot radius, centered on a point you can see 100 feet directly above you. The spell fails if you can’t see a point in the air where the storm cloud could appear (for example, if you are in a room that can’t accommodate the cloud).
When you cast the spell, choose a point you can see within range. A bolt of lightning flashes down from the cloud to that point. Each creature within 5 feet of that point must make a Dexterity saving throw. A creature takes 3d10 lightning damage on a failed save, or half as much damage on a successful one. On each of your turns until the spell ends, you can use your action to call down lightning in this way again, targeting the same point or a different one.
If you are outdoors in stormy conditions when you cast this spell, the spell gives you control over the existing storm instead of creating a new one. Under such conditions, the spell’s damage increases by 1d10.<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 4th or higher level, the damage increases by 1d10 for each slot level above 3rd.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Call Lightning and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Tidal Wave</span></td><td><span>1 action</span></td><td><span>120 feet</span></td><td><span>V, S, M · Instantaneous</span></td><td><span><details><summary>DEX save DC 13 · Druid · WIS</summary><br><em>Conjuration</em><br><br>You conjure up a wave of water that crashes down on an area within range. The area can be up to 30 feet long, up to 10 feet wide, and up to 10 feet tall. Each creature in that area must make a Dexterity saving throw. On a failure, a creature takes 4d8 bludgeoning damage and is knocked prone. On a success, a creature takes half as much damage and isn’t knocked prone. The water then spreads out across the ground in all directions, extinguishing unprotected flames in its area and within 30 feet of it.<br><br><strong>Material:</strong> a drop of water</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Tidal Wave and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr><tr><td><span>Erupting Earth</span></td><td><span>1 action</span></td><td><span>120 feet</span></td><td><span>V, S, M · Instantaneous</span></td><td><span><details><summary>DEX save DC 13 · Druid · WIS</summary><br><em>Transmutation</em><br><br>Choose a point you can see on the ground within range. A fountain of churned earth and stone erupts in a 20-foot cube centered on that point. Each creature in that area must make a Dexterity saving throw. A creature takes 3d12 bludgeoning damage on a failed save, or half as much damage on a successful one. Additionally, the ground in that area becomes difficult terrain until cleared away. Each 5-foot-square portion of the area requires at least 1 minute to clear by hand.<br><br><strong>Material:</strong> a piece of obsidian<br><br><strong>At Higher Levels:</strong> When you cast this spell using a spell slot of 3rd level or higher, the damage increases by 1d12 for each slot level above 2nd.</details></span></td><td><span><span style="white-space: nowrap;"><select title="Choose the spell-slot level to expend" style="margin-right: 0.35em;"><option value="standard:3">3rd (2 left)</option></select><button type="button" title="Cast Erupting Earth and expend the selected slot" style="margin-right: 0.35em;">Cast</button></span></span></td></tr></tbody></table></div>

# Equipment:

Medium Armor (half-plate)
4 Lesser HP: 2d4 + 2 (BA)
1 Greater HP: 4d4+4 (BA)

**Tankard of the Last Call**
1/LR: Roll a d4
1) Liquid Courage: ADV. on next attack roll
2) Drunken Fortitude: 1d8+CON temp HP
3) Slurred Time: Attacks against you have DISADV. until the start of your next turn
4) Drunken Reflexes: Take the Dodge Action as a Bonus Action

**Mirror Shard of Yesterday***
***A black glass fragment that never reflects the present moment.***
1/LR: Ask "What happened here within the last hour that time moved?"

**Feather of the Unlived Hour**
***A silvery grey feather that sheds faint dust resembling falling ash***
1/LR: Choose 1) Reroll Initiative or 2) Force any creature to reroll (any roll)

[[Bag of Holding\|Bag of Holding]]

# Features

<h3><span>Dwarf Features — PHB</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Feature</span></th><th class="table-view-th"><span>Level</span></th><th class="table-view-th"><span>Rules reminder</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Darkvision</span></td><td><span>1</span></td><td><span>Darkvision 60 ft.</span></td></tr><tr><td><span>Dwarven Resilience</span></td><td><span>1</span></td><td><span>Advantage against poison and resistance to poison damage.</span></td></tr><tr><td><span>Dwarven Combat Training</span></td><td><span>1</span></td><td><span>Legacy weapon-training proficiencies.</span></td></tr><tr><td><span>Tool Proficiency</span></td><td><span>1</span></td><td><span>Choose smith's tools, brewer's supplies, or mason's tools.</span></td></tr><tr><td><span>Stonecunning</span></td><td><span>1</span></td><td><span>Double PB on qualifying History checks about stonework.</span></td></tr></tbody></table></div><h3><span>Mountain Dwarf Features — PHB</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Feature</span></th><th class="table-view-th"><span>Level</span></th><th class="table-view-th"><span>Rules reminder</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Dwarven Armor Training</span></td><td><span>1</span></td><td><span>Gain light and medium armor proficiency.</span></td></tr></tbody></table></div><h3><span>Druid 6 Features — PHB</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Feature</span></th><th class="table-view-th"><span>Level</span></th><th class="table-view-th"><span>Rules reminder</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Druidic</span></td><td><span>1</span></td><td><span>Know the secret language of druids.</span></td></tr><tr><td><span>Spellcasting</span></td><td><span>1</span></td><td><span>WIS-based prepared primal spellcasting and ritual casting for prepared druid rituals.</span></td></tr><tr><td><span>Wild Shape</span></td><td><span>2</span></td><td><span>Transform into a known beast twice per short or long rest. Maximum CR 1/2; swimming allowed.</span></td></tr><tr><td><span>Druid Circle</span></td><td><span>2</span></td><td><span>Choose a druid subclass; its features appear separately.</span></td></tr><tr><td><span>Ability Score Improvement</span></td><td><span>4</span></td><td><span>Increase ability scores or select a permitted feat.</span></td></tr></tbody></table></div><h3><span>Circle of the Moon Features — PHB</span></h3><div><table class="dataview table-view-table"><thead class="table-view-thead"><tr class="table-view-tr-header"><th class="table-view-th"><span>Feature</span></th><th class="table-view-th"><span>Level</span></th><th class="table-view-th"><span>Rules reminder</span></th></tr></thead><tbody class="table-view-tbody"><tr><td><span>Combat Wild Shape</span></td><td><span>2</span></td><td><span>Wild Shape as a bonus action and spend slots to heal while transformed.</span></td></tr><tr><td><span>Circle Forms</span></td><td><span>2</span></td><td><span>Use stronger beast forms based on druid level.</span></td></tr><tr><td><span>Primal Strike</span></td><td><span>6</span></td><td><span>Wild Shape attacks count as magical for overcoming resistance and immunity.</span></td></tr></tbody></table></div>

# Background
Hailing from the 