import { clericDomainSpellDescription, clericDomainSpellsAtLevel } from "./clericDomainSpells2014.js";

/*
 * TANDORA UNIVERSAL FEATURE ENGINE
 * D&D 5e 2014 / legacy rules
 *
 * Blank-PC call:
 *   await dv.view("Tandora/System/features", { p: dv.current() });
 *
 * This catalog uses short rules reminders, not replacement rulebook text.
 * Source abbreviations and reprint notes are collected near the end of this file.
 */

export function deriveCharacterFeatures(p = {}) {

/* =========================================================
   HELPERS
   ========================================================= */

const norm = value => String(value ?? "")
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[’']/g, "")
  .replace(/[^a-z0-9]/g, "");

const arr = value => {
  if (value == null || value === "") return [];
  if (Array.isArray(value) || typeof value?.array === "function") return Array.from(value);
  return [value];
};

const unique = values => [...new Set(values.filter(Boolean))];
const clampLevel = value => Math.max(1, Math.min(20, Number(value) || 1));
const inferredChoices = new Map();

function propertyValue(names) {
  for (const name of arr(names)) {
    const value = p?.[name];
    if (value != null && arr(value).length) return arr(value).map(String).filter(Boolean).join(", ");
    const inferred = inferredChoices.get(name);
    if (inferred) return inferred;
  }
  return "";
}

function feature(name, level = 1, summary = "", extra = {}) {
  return { name, level, summary, ...extra };
}

function featuresFromMap(levelMap) {
  const result = [];
  for (const [levelText, specs] of Object.entries(levelMap)) {
    const level = Number(levelText);
    for (const spec of arr(specs)) {
      if (typeof spec === "object" && spec?.name) {
        result.push(feature(spec.name, level, spec.summary ?? "", spec));
        continue;
      }
      const [name, ...summaryParts] = String(spec).split("|");
      result.push(feature(name.trim(), level, summaryParts.join("|").trim()));
    }
  }
  return result;
}

function ancestry(name, source, featureSpecs, aliases = [], extra = {}) {
  return {
    name,
    source,
    aliases,
    features: featureSpecs.map(spec => {
      if (typeof spec === "object") return spec;
      const [levelAndName, ...summaryParts] = String(spec).split("|");
      const match = levelAndName.match(/^(\d+)\s*:\s*(.+)$/);
      return feature(match ? match[2] : levelAndName, match ? Number(match[1]) : 1, summaryParts.join("|").trim());
    }),
    ...extra
  };
}

function subclass(parent, name, source, levelMap, aliases = [], extra = {}) {
  return { parent, name, source, aliases, features: featuresFromMap(levelMap), ...extra };
}

function parseClassEntry(entry) {
  if (entry && typeof entry === "object" && !Array.isArray(entry)) {
    const name = entry.class ?? entry.name ?? entry.className;
    const level = entry.level ?? entry.classLevel;
    if (name) return [{ name: String(name), level: clampLevel(level) }];
    return Object.entries(entry).map(([key, value]) => ({ name: key, level: clampLevel(value) }));
  }

  const text = String(entry ?? "").trim();
  const match = text.match(/^(.+?)(?:\s*[:\-]\s*|\s+)(\d{1,2})$/);
  return text ? [{ name: (match ? match[1] : text).trim(), level: match ? clampLevel(match[2]) : null }] : [];
}

let parsedClasses = [];
for (const value of arr(p.classes)) parsedClasses.push(...parseClassEntry(value));
if (!parsedClasses.length && p.class) parsedClasses.push({ name: String(p.class), level: clampLevel(p.level) });
if (parsedClasses.length === 1 && parsedClasses[0].level == null) parsedClasses[0].level = clampLevel(p.level);

const classLevels = new Map();
for (const item of parsedClasses) {
  const key = norm(item.name);
  if (!key) continue;
  classLevels.set(key, Math.max(classLevels.get(key) ?? 0, item.level ?? 1));
}

const totalLevel = [...classLevels.values()].reduce((sum, level) => sum + level, 0) || clampLevel(p.level);
const proficiencyBonus = 2 + Math.floor((totalLevel - 1) / 4);

// Choice fields store the DM's plain-language selection. These short reminders
// make recognized choices useful at the table instead of displaying only a name.
const CHOICE_OPTION_DETAILS = {
  archery: "+2 to attack rolls made with ranged weapons.",
  blindfighting: "Blindsight out to 10 feet; within that range you can perceive anything not behind total cover, even while blinded or in darkness.",
  defense: "+1 AC while wearing armor.",
  dueling: "+2 damage while wielding a melee weapon in one hand and no other weapon.",
  greatweaponfighting: "When a two-handed or versatile melee weapon damage die shows 1 or 2, reroll it once and use the new result.",
  protection: "While wielding a shield, use your reaction to impose disadvantage on an attack against a creature within 5 feet.",
  twoweaponfighting: "Add your ability modifier to the damage of the second attack when fighting with two weapons.",
  thrownweaponfighting: "Draw a thrown weapon as part of the attack and gain +2 damage on a hit.",
  unarmedfighting: "Unarmed strikes deal 1d6 + STR, or 1d8 + STR with both hands free; a grappled creature can also take 1d4 damage each turn.",
  interception: "Use your reaction to reduce damage to a nearby creature by 1d10 + PB while holding a shield or weapon.",
  blessedwarrior: "Learn two cleric cantrips; Charisma is their spellcasting ability, and one cantrip may be exchanged when you gain a paladin level.",
  druidicwarrior: "Learn two druid cantrips; Wisdom is their spellcasting ability, and one cantrip may be exchanged when you gain a ranger level.",
  superiortechnique: "Learn one Battle Master maneuver and gain one d6 superiority die that returns on a short or long rest.",
  pactofthechain: "Learn Find Familiar as a ritual and may choose an imp, pseudodragon, quasit, or sprite familiar.",
  chain: "Learn Find Familiar as a ritual and may choose an imp, pseudodragon, quasit, or sprite familiar.",
  pactoftheblade: "Create or bind a pact weapon; you are proficient with it and can summon or dismiss it.",
  blade: "Create or bind a pact weapon; you are proficient with it and can summon or dismiss it.",
  pactofthetome: "Receive a Book of Shadows containing three cantrips from any class.",
  tome: "Receive a Book of Shadows containing three cantrips from any class.",
  pactofthetalisman: "The wearer may add 1d4 to a failed ability check a limited number of times per long rest.",
  talisman: "The wearer may add 1d4 to a failed ability check a limited number of times per long rest.",
  carefulspell: "Spend 1 sorcery point so chosen creatures automatically succeed on the spell's saving throw.",
  distantspell: "Spend 1 sorcery point to double a spell's range, or give a touch spell a 30-foot range.",
  empoweredspell: "Spend 1 sorcery point to reroll a number of spell damage dice up to your Charisma modifier.",
  extendedspell: "Spend 1 sorcery point to double a qualifying spell's duration, up to 24 hours.",
  heightenedspell: "Spend 3 sorcery points to give one target disadvantage on its first saving throw against the spell.",
  quickenedspell: "Spend 2 sorcery points to change a one-action spell's casting time to a bonus action.",
  seekingspell: "Spend 2 sorcery points to reroll a missed spell attack and use the new roll.",
  subtlespell: "Spend 1 sorcery point to cast without verbal or somatic components.",
  transmutedspell: "Spend 1 sorcery point to change acid, cold, fire, lightning, poison, or thunder damage to another type on that list.",
  twinnedspell: "Spend sorcery points to make an eligible single-target spell target a second creature.",
  colossusslayer: "Once per turn, deal an extra 1d8 damage to a creature already below its hit-point maximum.",
  giantkiller: "When a Large or larger creature within 5 feet attacks you, use your reaction to attack it after its attack resolves.",
  hordebreaker: "Once per turn, make another weapon attack against a different creature within 5 feet of the original target and in range.",
  escapethehorde: "Opportunity attacks against you have disadvantage.",
  multiattackdefense: "After a creature hits you, gain +4 AC against its remaining attacks for the rest of that turn.",
  steelwill: "You have advantage on saving throws against being frightened.",
  volley: "Use your action to make a ranged attack against any number of creatures within 10 feet of a point in your weapon's range.",
  whirlwindattack: "Use your action to make a melee attack against any number of creatures within 5 feet, with a separate roll for each.",
  evasion: "On a Dexterity save for half damage, take no damage on a success and half on a failure.",
  standagainstthetide: "When a hostile creature misses you with a melee attack, use your reaction to redirect it toward another creature.",
  uncannydodge: "When an attacker you can see hits you, use your reaction to halve that attack's damage.",
  bear: "While raging, resist all damage except psychic damage.",
  eagle: "While raging, Dash as a bonus action and impose disadvantage on opportunity attacks against you.",
  wolf: "While raging, allies have advantage on melee attacks against hostile creatures within 5 feet of you.",
  elk: "While raging and not in heavy armor, your walking speed increases by 15 feet.",
  tiger: "While raging, add 10 feet to long jumps and 3 feet to high jumps.",
};

const FEATURE_DEFAULT_SUMMARIES = {
  fightingstyle: "Adopt a combat specialization; the selected style's reminder appears here when recognized.",
  totemspirit: "Choose an animal spirit that grants a benefit while raging.",
  aspectofthebeast: "Choose a totemic exploration benefit.",
  totemicattunement: "Choose a high-level totem benefit used while raging.",
  stormaura: "Choose a desert, sea, or tundra aura that creates an effect while raging.",
  stormsoul: "Your chosen storm environment grants a matching resistance and utility benefit.",
  ragingstorm: "Your chosen storm environment grants a reaction or control effect while raging.",
  formofthebeast: "When you rage, manifest a bite, claws, or tail natural weapon.",
  circlespells: "Your chosen land grants additional always-prepared druid spells.",
  spirittotem: "Summon a Bear, Hawk, or Unicorn spirit with a different aura benefit.",
  starryform: "Choose Archer, Chalice, or Dragon when assuming your Starry Form.",
  maneuvers: "Your selected Battle Master maneuvers spend superiority dice to modify attacks, movement, or defenses.",
  arcaneshot: "Your selected Arcane Shot options add magical effects to qualifying bow attacks.",
  runecarver: "Each chosen rune grants a passive benefit and an activated magical effect.",
  elementaldisciplines: "Your selected disciplines spend ki to produce elemental effects.",
  pathofthekensei: "Choose melee and ranged kensei weapons that receive your tradition's benefits.",
  channeldivinity: "Your oath grants two Channel Divinity options, each usable through your shared Channel Divinity resource.",
  huntersprey: "Choose Colossus Slayer, Giant Killer, or Horde Breaker as your offensive hunting technique.",
  defensivetactics: "Choose Escape the Horde, Multiattack Defense, or Steel Will.",
  multiattack: "Choose Volley or Whirlwind Attack.",
  superiorhuntersdefense: "Choose Evasion, Stand Against the Tide, or Uncanny Dodge.",
  companion: "Record the beast or primal companion form and use its own statistics.",
  dragonancestor: "Choose the dragon type that determines the associated damage type and language.",
  divinemagic: "Choose the cleric affinity that grants one additional sorcerer spell.",
  lunarembodiment: "Choose a lunar phase that determines granted spells and related Lunar Boons.",
  expandedspelllist: "Your chosen genie kind determines the patron's expanded spells and elemental damage type.",
  thethirdeye: "Choose Darkvision, Ethereal Sight, Greater Comprehension, or See Invisibility until the next rest.",
  transmutersstone: "Choose a benefit for the stone; you can change it when casting a transmutation spell of 1st level or higher.",
  mastertransmuter: "Consume the Transmuter's Stone to choose one powerful transmutation effect.",
  variabletrait: "Choose darkvision or one skill proficiency for the Custom Lineage.",
  feat: "The selected feat grants its printed benefits and any listed prerequisites still apply.",
};

function selectedChoiceDetails(chosen) {
  const selections = String(chosen ?? "")
    .split(/\s*(?:,|;|\||\/|\band\b)\s*/i)
    .map(value => value.trim())
    .filter(Boolean);
  return unique(selections.map(value => {
    const detail = CHOICE_OPTION_DETAILS[norm(value)];
    return detail ? `${value}: ${detail}` : "";
  }));
}

function scaleAt(entries, level) {
  return [...arr(entries)]
    .filter(entry => level >= Number(entry.level ?? 1))
    .sort((a, b) => Number(b.level ?? 1) - Number(a.level ?? 1))[0] ?? null;
}

function optionalEnabled(item) {
  if (!item.optional) return true;
  if (p.include_optional_class_features === true) return true;
  const selected = arr(p.optional_class_features).map(norm);
  return selected.includes("all") || selected.includes(norm(item.name));
}

function resolvedSummary(item, level, context = {}) {
  const ctx = { p, level, classLevel: level, totalLevel, proficiencyBonus, ...context };
  let text = typeof item.summary === "function" ? item.summary(ctx) : String(item.summary ?? "");
  if (!text) text = FEATURE_DEFAULT_SUMMARIES[norm(item.name)] ?? "";
  const scaled = scaleAt(item.scaling, level);
  if (scaled?.text) {
    const scaleText = typeof scaled.text === "function" ? scaled.text(ctx) : scaled.text;
    text += `${text ? " " : ""}${scaleText}`;
  }
  if (item.choice) {
    const chosen = propertyValue(item.choice);
    text += chosen ? `${text ? " " : ""}**Chosen:** ${chosen}.` : `${text ? " " : ""}*Choice not entered.*`;
    const details = selectedChoiceDetails(chosen);
    if (details.length) text += ` **Choice details:** ${details.join(" ")}`;
  }
  if (item.optional) text = `*Optional feature.* ${text}`;
  return text || "See the cited source for the complete rules.";
}

function availableFeatures(items, level) {
  const enabledItems = arr(items).filter(item => optionalEnabled(item));
  const replacedNames = new Set(enabledItems.flatMap(item => arr(item.replaces).map(norm)));
  const blessedStrikesEnabled = p.include_optional_class_features === true
    || arr(p.optional_class_features).map(norm).includes("blessedstrikes");

  return enabledItems
    .filter(item => !replacedNames.has(norm(item.name)))
    .filter(item => !(blessedStrikesEnabled && ["divinestrike", "potentspellcasting"].includes(norm(item.name))))
    .filter(item => {
      if (item.repeatLevels) return item.repeatLevels.some(unlock => level >= unlock);
      return level >= Number(item.level ?? 1);
    })
    .map(item => {
      const repeats = item.repeatLevels?.filter(unlock => level >= unlock).length ?? 0;
      return {
        ...item,
        displayName: repeats > 1 ? `${item.name} ×${repeats}` : item.name,
        displayLevel: item.repeatLevels
          ? item.repeatLevels.filter(unlock => level >= unlock).join(", ")
          : String(item.level ?? 1),
        displaySummary: resolvedSummary(item, level)
      };
    });
}

/* =========================================================
   CUSTOM CONTENT

   Keep homebrew in these four objects. A custom entry uses
   the same shape as the standard entries below. Custom keys
   must be unique after punctuation and spaces are removed.
   ========================================================= */

const CUSTOM_RACES = {
  /*
  stonefolk: ancestry("Stonefolk", "Tandora", [
    "Stoneborn|Advantage on checks concerning natural stone."
  ])
  */
};

const CUSTOM_SUBRACES = {
  /*
  stoneblooddwarf: ancestry("Stoneblood Dwarf", "Tandora", [
    "Granite Hide|Your custom rules reminder."
  ], ["Stoneblood"], { parent: "dwarf" })
  */
};

const CUSTOM_CLASSES = {
  /*
  mystic: {
    name: "Mystic",
    aliases: [],
    source: "Tandora",
    features: [feature("Custom Feature", 1, "Your custom rules reminder.")]
  }
  */
};

const CUSTOM_SUBCLASSES = {
  /*
  custompath: subclass("barbarian", "Path of Example", "Tandora", {
    3: "Example Feature|Your custom rules reminder."
  })
  */
};

/* =========================================================
   STANDARD BASE CLASSES
   ========================================================= */

const asi = levels => feature("Ability Score Improvement", levels[0], "Increase ability scores or select a permitted feat.", { repeatLevels: levels });

const STANDARD_CLASSES = {
  artificer: {
    name: "Artificer", aliases: [], source: "TCE / ERLW",
    features: [
      feature("Magical Tinkering", 1, "Imbue Tiny objects with minor magical effects."),
      feature("Spellcasting", 1, "INT-based prepared half-casting; ritual casting with an artificer spell prepared."),
      feature("Infuse Item", 2, "Learn infusions and maintain a level-based number of infused items.", { choice: ["artificer_infusions", "infusions"] }),
      feature("Artificer Specialist", 3, "Choose an artificer subclass; its features appear separately."),
      feature("The Right Tool for the Job", 3, "Create one set of artisan's tools using thieves' or artisan's tools."),
      asi([4, 8, 12, 16, 19]),
      feature("Tool Expertise", 6, "Double PB for ability checks using tools in which you are proficient."),
      feature("Flash of Genius", 7, "Reaction: add INT modifier to a nearby ability check or saving throw; limited uses."),
      feature("Magic Item Adept", 10, "Attune to more magic items and craft common/uncommon items faster and cheaper."),
      feature("Spell-Storing Item", 11, "Store a 1st- or 2nd-level artificer spell in an item for repeated use."),
      feature("Magic Item Savant", 14, "Attune to more items and ignore many attunement requirements."),
      feature("Magic Item Master", 18, "Attune to as many as six magic items."),
      feature("Soul of Artifice", 20, "Gain save bonuses from attuned items and expend an infusion to avoid dropping to 0 HP.")
    ]
  },

  barbarian: {
    name: "Barbarian", aliases: [], source: "PHB",
    features: [
      feature("Rage", 1, "Bonus action: gain key Strength and durability benefits while raging.", { scaling: [
        { level: 1, text: "2 rages; +2 damage." }, { level: 3, text: "3 rages; +2 damage." },
        { level: 6, text: "4 rages; +2 damage." }, { level: 9, text: "4 rages; +3 damage." },
        { level: 12, text: "5 rages; +3 damage." }, { level: 16, text: "5 rages; +4 damage." },
        { level: 17, text: "6 rages; +4 damage." }, { level: 20, text: "Unlimited rages; +4 damage." }
      ]}),
      feature("Unarmored Defense", 1, "Without armor, AC equals 10 + DEX modifier + CON modifier; a shield is allowed."),
      feature("Reckless Attack", 2, "Gain advantage on Strength melee attacks this turn, but attacks against you gain advantage."),
      feature("Danger Sense", 2, "Advantage on visible Dexterity-save effects while able to act."),
      feature("Primal Path", 3, "Choose a barbarian subclass; its features appear separately."),
      asi([4, 8, 12, 16, 19]),
      feature("Extra Attack", 5, "Attack twice when you take the Attack action."),
      feature("Fast Movement", 5, "+10 ft. speed while not wearing heavy armor."),
      feature("Feral Instinct", 7, "Advantage on initiative and a way to act when surprised by immediately raging."),
      feature("Instinctive Pounce", 7, "When entering rage, move up to half your speed.", { optional: true }),
      feature("Brutal Critical", 9, "Roll extra weapon damage dice on a melee critical hit.", { scaling: [
        { level: 9, text: "+1 die." }, { level: 13, text: "+2 dice." }, { level: 17, text: "+3 dice." }
      ]}),
      feature("Relentless Rage", 11, "While raging, a Constitution save can leave you at 1 HP instead of 0; repeated saves become harder."),
      feature("Persistent Rage", 15, "Rage ends early only if you fall unconscious or choose to end it."),
      feature("Indomitable Might", 18, "A low Strength check result can be replaced by your Strength score."),
      feature("Primal Champion", 20, "Strength and Constitution each increase by 4, with a maximum of 24.")
    ]
  },

  bard: {
    name: "Bard", aliases: [], source: "PHB",
    features: [
      feature("Spellcasting", 1, "CHA-based bard spellcasting and ritual casting for known ritual spells."),
      feature("Bardic Inspiration", 1, "Bonus action: grant an inspiration die usable on an attack, check, or save.", { scaling: [
        { level: 1, text: "Die: d6." }, { level: 5, text: "Die: d8." }, { level: 10, text: "Die: d10." }, { level: 15, text: "Die: d12." }
      ]}),
      feature("Magical Inspiration", 2, "Bardic Inspiration can improve healing or spell damage.", { optional: true }),
      feature("Jack of All Trades", 2, "Add half PB to ability checks that do not already include PB."),
      feature("Song of Rest", 2, "Allies spending Hit Dice during a short rest regain extra HP.", { scaling: [
        { level: 2, text: "Extra healing: d6." }, { level: 9, text: "d8." }, { level: 13, text: "d10." }, { level: 17, text: "d12." }
      ]}),
      feature("Bard College", 3, "Choose a bard subclass; its features appear separately."),
      feature("Expertise", 3, "Double PB for chosen proficient skills; select two more at level 10.", { choice: ["bard_expertise", "expertise"] }),
      asi([4, 8, 12, 16, 19]),
      feature("Bardic Versatility", 4, "At ASI levels, exchange a bard cantrip or an Expertise skill.", { optional: true }),
      feature("Font of Inspiration", 5, "Bardic Inspiration recharges on a short or long rest."),
      feature("Countercharm", 6, "Action: nearby allies gain advantage against being frightened or charmed until your next turn."),
      feature("Magical Secrets", 10, "Learn two spells from any class each time gained.", { repeatLevels: [10, 14, 18], choice: "magical_secrets" }),
      feature("Superior Inspiration", 20, "Regain one Bardic Inspiration use when initiative starts and you have none.")
    ]
  },

  cleric: {
    name: "Cleric", aliases: [], source: "PHB",
    features: [
      feature("Spellcasting", 1, "WIS-based prepared divine spellcasting and ritual casting for prepared cleric rituals."),
      feature("Divine Domain", 1, "Choose a cleric subclass; its features appear separately."),
      feature("Channel Divinity", 2, "Use Turn Undead or a domain option; recharges on a short or long rest.", { scaling: [
        { level: 2, text: "1 use." }, { level: 6, text: "2 uses." }, { level: 18, text: "3 uses." }
      ]}),
      feature("Harness Divine Power", 2, "Spend Channel Divinity to recover a spell slot; uses scale with PB.", { optional: true }),
      asi([4, 8, 12, 16, 19]),
      feature("Cantrip Versatility", 4, "At ASI levels, replace a cleric cantrip.", { optional: true }),
      feature("Destroy Undead", 5, "Turn Undead destroys sufficiently weak undead.", { scaling: [
        { level: 5, text: "CR 1/2." }, { level: 8, text: "CR 1." }, { level: 11, text: "CR 2." }, { level: 14, text: "CR 3." }, { level: 17, text: "CR 4." }
      ]}),
      feature("Blessed Strikes", 8, "Choose a Tasha's replacement for Divine Strike or Potent Spellcasting.", { optional: true }),
      feature("Divine Intervention", 10, "Request direct aid from your deity; success chance normally equals cleric level percent."),
      feature("Improved Divine Intervention", 20, "Divine Intervention succeeds automatically.")
    ]
  },

  druid: {
    name: "Druid", aliases: [], source: "PHB",
    features: [
      feature("Druidic", 1, "Know the secret language of druids."),
      feature("Spellcasting", 1, "WIS-based prepared primal spellcasting and ritual casting for prepared druid rituals."),
      feature("Wild Shape", 2, "Transform into a known beast twice per short or long rest.", { scaling: [
        { level: 2, text: "Maximum CR 1/4; no swim or fly speed." },
        { level: 4, text: "Maximum CR 1/2; swimming allowed." },
        { level: 8, text: "Maximum CR 1; flying allowed." }
      ]}),
      feature("Wild Companion", 2, "Spend Wild Shape to cast Find Familiar temporarily without material components.", { optional: true }),
      feature("Druid Circle", 2, "Choose a druid subclass; its features appear separately."),
      asi([4, 8, 12, 16, 19]),
      feature("Cantrip Versatility", 4, "At ASI levels, replace a druid cantrip.", { optional: true }),
      feature("Timeless Body", 18, "Age at one-tenth the normal rate."),
      feature("Beast Spells", 18, "Cast many druid spells while using Wild Shape."),
      feature("Archdruid", 20, "Unlimited Wild Shape uses and improved spellcasting while transformed.")
    ]
  },

  fighter: {
    name: "Fighter", aliases: [], source: "PHB",
    features: [
      feature("Fighting Style", 1, "Choose a fighting style.", { choice: ["fighter_fighting_style", "fighting_style"] }),
      feature("Second Wind", 1, "Bonus action: regain 1d10 + fighter level HP once per short or long rest."),
      feature("Action Surge", 2, "Take one additional action on your turn; uses recharge on a short or long rest.", { scaling: [
        { level: 2, text: "1 use." }, { level: 17, text: "2 uses, but only once per turn." }
      ]}),
      feature("Martial Versatility", 4, "At ASI levels, exchange a fighting style or Battle Master maneuver.", { optional: true }),
      feature("Martial Archetype", 3, "Choose a fighter subclass; its features appear separately."),
      asi([4, 6, 8, 12, 14, 16, 19]),
      feature("Extra Attack", 5, "Make additional attacks with the Attack action.", { scaling: [
        { level: 5, text: "2 attacks." }, { level: 11, text: "3 attacks." }, { level: 20, text: "4 attacks." }
      ]}),
      feature("Indomitable", 9, "Reroll a failed saving throw; you must use the new roll.", { scaling: [
        { level: 9, text: "1 use/LR." }, { level: 13, text: "2 uses/LR." }, { level: 17, text: "3 uses/LR." }
      ]})
    ]
  },

  monk: {
    name: "Monk", aliases: [], source: "PHB",
    features: [
      feature("Unarmored Defense", 1, "Without armor or shield, AC equals 10 + DEX modifier + WIS modifier."),
      feature("Martial Arts", 1, "Use Dexterity with monk weapons/unarmed strikes and gain a bonus-action unarmed strike.", { scaling: [
        { level: 1, text: "Martial Arts die: d4." }, { level: 5, text: "d6." }, { level: 11, text: "d8." }, { level: 17, text: "d10." }
      ]}),
      feature("Ki", 2, ({ classLevel }) => `${classLevel} ki points; recharge after a qualifying short or long rest.`, { choice: "ki_features" }),
      feature("Dedicated Weapon", 2, "Designate a proficient non-heavy, non-special weapon as a monk weapon.", { optional: true }),
      feature("Unarmored Movement", 2, "Gain speed while unarmored and without a shield.", { scaling: [
        { level: 2, text: "+10 ft." }, { level: 6, text: "+15 ft." }, { level: 10, text: "+20 ft." },
        { level: 14, text: "+25 ft." }, { level: 18, text: "+30 ft." }
      ]}),
      feature("Ki-Fueled Attack", 3, "After spending ki during your action, make a monk-weapon or unarmed attack as a bonus action.", { optional: true }),
      feature("Monastic Tradition", 3, "Choose a monk subclass; its features appear separately."),
      feature("Deflect Missiles", 3, "Reaction: reduce ranged weapon damage; catch and return the missile if reduced to 0."),
      asi([4, 8, 12, 16, 19]),
      feature("Quickened Healing", 4, "Spend ki and an action to roll Martial Arts dice and regain HP.", { optional: true }),
      feature("Slow Fall", 4, "Reaction: reduce falling damage by five times your monk level."),
      feature("Extra Attack", 5, "Attack twice when you take the Attack action."),
      feature("Stunning Strike", 5, "Spend ki after a melee hit; target makes a Constitution save or is stunned briefly."),
      feature("Focused Aim", 5, "Spend ki after missing to increase the attack roll.", { optional: true }),
      feature("Ki-Empowered Strikes", 6, "Unarmed strikes count as magical for overcoming resistance and immunity."),
      feature("Evasion", 7, "Dexterity-save effects deal no damage on a success and half on a failure."),
      feature("Stillness of Mind", 7, "Use an action to end one effect charming or frightening you."),
      feature("Unarmored Movement Improvement", 9, "Move across vertical surfaces and liquids during your turn."),
      feature("Purity of Body", 10, "Immune to disease and poison."),
      feature("Tongue of the Sun and Moon", 13, "Understand all spoken languages and be understood by creatures that know a language."),
      feature("Diamond Soul", 14, "Proficiency in all saving throws; spend ki to reroll a failed save."),
      feature("Timeless Body", 15, "Avoid magical aging and bodily frailty; no food or water required."),
      feature("Empty Body", 18, "Spend ki for invisibility plus broad resistance, or to cast Astral Projection."),
      feature("Perfect Self", 20, "Regain 4 ki when initiative starts and none remain.")
    ]
  },

  paladin: {
    name: "Paladin", aliases: [], source: "PHB",
    features: [
      feature("Divine Sense", 1, "Detect certain celestials, fiends, undead, and consecrated or desecrated places nearby."),
      feature("Lay on Hands", 1, ({ classLevel }) => `Healing pool: ${classLevel * 5} HP per long rest; may also cure poison or disease.`),
      feature("Fighting Style", 2, "Choose a fighting style.", { choice: ["paladin_fighting_style", "fighting_style"] }),
      feature("Spellcasting", 2, "CHA-based prepared half-casting using a holy symbol."),
      feature("Divine Smite", 2, "After a melee weapon hit, expend a spell slot for radiant damage."),
      feature("Divine Health", 3, "Immune to disease."),
      feature("Sacred Oath", 3, "Choose a paladin subclass; its features appear separately."),
      feature("Harness Divine Power", 3, "Spend Channel Divinity to recover a spell slot.", { optional: true }),
      asi([4, 8, 12, 16, 19]),
      feature("Martial Versatility", 4, "At ASI levels, exchange your fighting style.", { optional: true }),
      feature("Extra Attack", 5, "Attack twice when you take the Attack action."),
      feature("Aura of Protection", 6, "You and nearby allies add your CHA modifier to saving throws; radius improves at level 18."),
      feature("Aura of Courage", 10, "You and nearby allies cannot be frightened; radius improves at level 18."),
      feature("Improved Divine Smite", 11, "Melee weapon hits deal an extra 1d8 radiant damage."),
      feature("Cleansing Touch", 14, "Action: end a spell on yourself or a willing creature; limited uses."),
      feature("Aura Improvements", 18, "Your paladin and oath auras expand to 30 feet.")
    ]
  },

  ranger: {
    name: "Ranger", aliases: [], source: "PHB",
    features: [
      feature("Favored Enemy", 1, "Choose favored enemy types and gain tracking/knowledge benefits.", { choice: "favored_enemy" }),
      feature("Favored Foe", 1, "Mark a creature after a hit to deal limited extra damage; replaces Favored Enemy.", { optional: true, replaces: "Favored Enemy", scaling: [
        { level: 1, text: "Damage: d4." }, { level: 6, text: "d6." }, { level: 14, text: "d8." }
      ]}),
      feature("Natural Explorer", 1, "Choose favored terrains and gain travel/exploration benefits.", { choice: "favored_terrain" }),
      feature("Deft Explorer", 1, "Canny, Roving, and Tireless improvements; replaces Natural Explorer.", { optional: true, replaces: "Natural Explorer" }),
      feature("Fighting Style", 2, "Choose a fighting style.", { choice: ["ranger_fighting_style", "fighting_style"] }),
      feature("Spellcasting", 2, "WIS-based ranger half-casting."),
      feature("Spellcasting Focus", 2, "Use a druidic focus for ranger spells.", { optional: true }),
      feature("Ranger Archetype", 3, "Choose a ranger subclass; its features appear separately."),
      feature("Primeval Awareness", 3, "Spend a slot to sense broad creature categories nearby."),
      feature("Primal Awareness", 3, "Learn and freely cast certain nature spells; replaces Primeval Awareness.", { optional: true, replaces: "Primeval Awareness" }),
      asi([4, 8, 12, 16, 19]),
      feature("Martial Versatility", 4, "At ASI levels, exchange your fighting style.", { optional: true }),
      feature("Extra Attack", 5, "Attack twice when you take the Attack action."),
      feature("Land's Stride", 8, "Move through nonmagical plants and difficult terrain more easily."),
      feature("Hide in Plain Sight", 10, "Prepare camouflage to improve hiding while stationary."),
      feature("Nature's Veil", 10, "Bonus action: become briefly invisible; replaces Hide in Plain Sight.", { optional: true, replaces: "Hide in Plain Sight" }),
      feature("Vanish", 14, "Hide as a bonus action and cannot be tracked nonmagically unless desired."),
      feature("Feral Senses", 18, "Fight unseen nearby creatures without the usual disadvantage and sense invisible creatures nearby."),
      feature("Foe Slayer", 20, "Once per turn, add WIS modifier to an attack or damage roll against a favored foe/enemy.")
    ]
  },

  rogue: {
    name: "Rogue", aliases: [], source: "PHB",
    features: [
      feature("Expertise", 1, "Choose two skill proficiencies (or one skill and thieves' tools) you already have. Your proficiency bonus is doubled for any ability check you make with them. At 6th level, choose two more proficiencies (skill or tools) to gain this benefit.", { choice: ["rogue_expertise", "expertise"] }),
      feature("Sneak Attack", 1, "Once per turn, you can deal extra damage to one creature you hit with an attack if you have advantage on the roll. You don't need advantage if another enemy of the target is within 5 feet of it, that enemy isn't incapacitated, and you don't have disadvantage on the attack. The attack must use a finesse or ranged weapon. Extra damage at your current level:", { scaling: Array.from({ length: 10 }, (_, i) => ({ level: 1 + i * 2, text: `${i + 1}d6.` })) }),
      feature("Thieves' Cant", 1, "You know thieves' cant, a secret mix of dialect, jargon, and code that lets you hide messages in seemingly normal conversation. Only another creature that knows thieves' cant understands such messages. It takes four times longer to convey such a message than to speak the same idea plainly. You also understand a set of secret signs and symbols used to convey short, simple messages (warnings, presence of danger, etc.)."),
      feature("Cunning Action", 2, "Your quick thinking and agility let you move and act quickly. You can take a bonus action on each of your turns to take the Dash, Disengage, or Hide action."),
      feature("Steady Aim", 3, "As a bonus action, you give yourself advantage on your next attack roll on the current turn, but only if you have not moved during this turn. You can use this feature only if you haven't already moved on this turn, and doing so ends any remaining movement you have available.", { optional: true }),
      feature("Roguish Archetype", 3, "Choose a roguish archetype (Thief, Assassin, Arcane Trickster, etc.); its features appear separately and grant additional features at 3rd, 9th, 13th, and 17th level."),
      asi([4, 8, 10, 12, 16, 19]),
      feature("Uncanny Dodge", 5, "When an attacker you can see hits you with an attack, you can use your reaction to halve the attack's damage against you (rounded down, applied after any resistances or vulnerabilities)."),
      feature("Evasion", 7, "When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage (such as a fireball), you instead take no damage if you succeed on the save, and only half damage if you fail. This doesn't work if you are incapacitated."),
      feature("Reliable Talent", 11, "Whenever you make an ability check that lets you add your proficiency bonus, you can treat a d20 roll of 9 or lower as a 10. This applies only to checks using a skill or tool proficiency you have, and only when the roll would otherwise be a 9 or less."),
      feature("Blindsense", 14, "If you are able to hear, you are aware of the location of any hidden or invisible creature within 10 feet of you, provided that creature isn't behind total cover and isn't itself completely silent."),
      feature("Slippery Mind", 15, "You gain proficiency in Wisdom saving throws, on top of whatever saving throw proficiencies you already have from your class and background."),
      feature("Elusive", 18, "You are so evasive that attackers rarely gain the upper hand against you. No attack roll has advantage against you while you aren't incapacitated, even if the attacker would normally gain advantage from some other source (such as being unseen by you)."),
      feature("Stroke of Luck", 20, "Once per short or long rest, if your attack misses a target within range, you can turn the miss into a hit. Alternatively, if you fail an ability check, you can treat the d20 roll as a 20 instead. You must decide to use this feature before the DM says whether the roll succeeds or fails.")
    ]
  },

  sorcerer: {
    name: "Sorcerer", aliases: [], source: "PHB",
    features: [
      feature("Spellcasting", 1, "CHA-based innate spellcasting."),
      feature("Sorcerous Origin", 1, "Choose a sorcerer subclass; its features appear separately."),
      feature("Font of Magic", 2, ({ classLevel }) => `${classLevel} sorcery points; convert between points and spell slots.`),
      feature("Metamagic", 3, "Learn ways to alter spells by spending sorcery points.", { choice: "metamagic" }),
      feature("Sorcerous Versatility", 4, "At ASI levels, exchange a Metamagic option or sorcerer cantrip.", { optional: true }),
      asi([4, 8, 12, 16, 19]),
      feature("Magical Guidance", 5, "Spend a sorcery point to reroll a failed ability check.", { optional: true }),
      feature("Sorcerous Restoration", 20, "Regain 4 sorcery points after a short rest.")
    ]
  },

  warlock: {
    name: "Warlock", aliases: [], source: "PHB",
    features: [
      feature("Otherworldly Patron", 1, "Choose a warlock subclass; its features appear separately."),
      feature("Pact Magic", 1, "CHA-based pact spellcasting; pact slots recharge on a short or long rest."),
      feature("Eldritch Invocations", 2, "Learn selectable supernatural abilities; prerequisites still apply.", { choice: ["eldritch_invocations", "invocations"], scaling: [
        { level: 2, text: "2 known." }, { level: 5, text: "3 known." }, { level: 7, text: "4 known." },
        { level: 9, text: "5 known." }, { level: 12, text: "6 known." }, { level: 15, text: "7 known." }, { level: 18, text: "8 known." }
      ]}),
      feature("Pact Boon", 3, "Choose Chain, Blade, Tome, or an available later pact boon.", { choice: "pact_boon" }),
      feature("Pact Boon Option: Pact of the Talisman", 3, "Tasha's optional pact boon granting a protective talisman.", { optional: true }),
      feature("Eldritch Versatility", 4, "At ASI levels, replace certain cantrips, pact boon choices, or Mystic Arcanum spells.", { optional: true }),
      asi([4, 8, 12, 16, 19]),
      feature("Mystic Arcanum", 11, "Choose one high-level spell castable once per long rest at each listed spell level.", { repeatLevels: [11, 13, 15, 17], choice: "mystic_arcanum" }),
      feature("Eldritch Master", 20, "Spend 1 minute entreating your patron to recover all Pact Magic slots once per long rest.")
    ]
  },

  wizard: {
    name: "Wizard", aliases: ["mage"], source: "PHB",
    features: [
      feature("Spellcasting", 1, "INT-based prepared arcane spellcasting using a spellbook; ritual casting for book rituals."),
      feature("Arcane Recovery", 1, "Once per day after a short rest, recover spell-slot levels totaling half wizard level rounded up."),
      feature("Arcane Tradition", 2, "Choose a wizard subclass; its features appear separately."),
      feature("Cantrip Formulas", 3, "After a long rest, exchange a wizard cantrip for another from the wizard list.", { optional: true }),
      asi([4, 8, 12, 16, 19]),
      feature("Spell Mastery", 18, "Choose a 1st- and 2nd-level wizard spell to cast at will at their lowest levels.", { choice: "spell_mastery" }),
      feature("Signature Spells", 20, "Choose two 3rd-level wizard spells that are always prepared and each cast freely once per rest.", { choice: "signature_spells" })
    ]
  }
};

/* =========================================================
   OFFICIAL SUBCLASSES

   Setting-specific WotC options remain official entries but
   carry a settingOnly flag. UA and third-party subclasses are
   intentionally not placed in this standard catalog.
   ========================================================= */

const STANDARD_SUBCLASSES = {
  /* ARTIFICER */
  alchemist: subclass("artificer", "Alchemist", "TCE / ERLW", {
    3: ["Tool Proficiency|Gain alchemist's supplies proficiency.", "Alchemist Spells|Always prepare the specialist spell list.", "Experimental Elixir|Create or spend slots on random/chosen magical elixirs."],
    5: "Alchemical Savant|Add INT modifier to one roll of certain healing or elemental spells cast through supplies.",
    9: "Restorative Reagents|Elixirs grant temporary HP and you gain limited Lesser Restoration.",
    15: "Chemical Mastery|Gain acid and poison resistance plus limited Greater Restoration and Heal."
  }),
  armorer: subclass("artificer", "Armorer", "TCE", {
    3: ["Tools of the Trade|Gain heavy armor and smith's tools proficiency.", "Armorer Spells|Always prepare the specialist spell list.", "Arcane Armor|Turn armor into a spellcasting focus that ignores Strength requirements.", "Armor Model|Choose Guardian or Infiltrator armor weapons and benefits."],
    5: "Extra Attack|Attack twice with the Attack action.",
    9: "Armor Modifications|Infuse separate pieces of arcane armor and maintain extra armor infusions.",
    15: "Perfected Armor|Improve the special benefit of your chosen armor model."
  }),
  artillerist: subclass("artificer", "Artillerist", "TCE / ERLW", {
    3: ["Tool Proficiency|Gain woodcarver's tools proficiency.", "Artillerist Spells|Always prepare the specialist spell list.", "Eldritch Cannon|Create a flamethrower, force ballista, or protector cannon."],
    5: "Arcane Firearm|A special focus adds 1d8 to one artificer spell damage roll.",
    9: "Explosive Cannon|Cannon damage improves and it can be detonated.",
    15: "Fortified Position|Maintain two cannons and grant nearby half cover."
  }),
  battlesmith: subclass("artificer", "Battle Smith", "TCE / ERLW", {
    3: ["Tool Proficiency|Gain smith's tools proficiency.", "Battle Smith Spells|Always prepare the specialist spell list.", "Battle Ready|Gain martial weapons and use INT with magical weapons.", "Steel Defender|Create a construct companion that acts with your commands."],
    5: "Extra Attack|Attack twice with the Attack action.",
    9: "Arcane Jolt|A magical weapon or defender can deal extra damage or heal nearby creatures.",
    15: "Improved Defender|Improve Arcane Jolt and the defender's reaction damage."
  }, ["Battlesmith"]),

  /* BARBARIAN */
  berserker: subclass("barbarian", "Path of the Berserker", "PHB", {
    3: "Frenzy|Choose to frenzy when raging for a bonus-action melee attack; legacy version causes exhaustion afterward.",
    6: "Mindless Rage|Cannot be charmed or frightened while raging; entering rage suspends those effects.",
    10: "Intimidating Presence|Action: frighten a nearby creature using Charisma.",
    14: "Retaliation|Reaction: make a melee attack against a nearby creature that damages you."
  }, ["Berserker"]),
  totemwarrior: subclass("barbarian", "Path of the Totem Warrior", "PHB", {
    3: ["Spirit Seeker|Cast Beast Sense and Speak with Animals as rituals.", { name: "Totem Spirit", choice: ["totem_spirit", "totem"] }],
    6: { name: "Aspect of the Beast", choice: "totem_aspect" },
    10: "Spirit Walker|Cast Commune with Nature as a ritual.",
    14: { name: "Totemic Attunement", choice: "totem_attunement" }
  }, ["Totem Warrior"]),
  battlerager: subclass("barbarian", "Path of the Battlerager", "SCAG", {
    3: "Battlerager Armor|Use spiked armor for a bonus attack and grappling damage.",
    6: "Reckless Abandon|Gain temporary HP when using Reckless Attack while raging.",
    10: "Battlerager Charge|Dash as a bonus action while raging.",
    14: "Spiked Retribution|Nearby attackers take piercing damage when they hit you while you rage in spiked armor."
  }, ["Battlerager"], { settingOnly: true }),
  ancestralguardian: subclass("barbarian", "Path of the Ancestral Guardian", "XGE", {
    3: "Ancestral Protectors|Your first rage hit hinders that target's attacks against anyone else.",
    6: "Spirit Shield|Reaction: reduce damage to a nearby creature; reduction scales at later levels.",
    10: "Consult the Spirits|Cast Augury or Clairvoyance through ancestral spirits.",
    14: "Vengeful Ancestors|Spirit Shield also deals force damage to the attacker."
  }, ["Ancestral Guardian"]),
  stormherald: subclass("barbarian", "Path of the Storm Herald", "XGE", {
    3: { name: "Storm Aura", choice: "storm_aura" },
    6: { name: "Storm Soul", choice: "storm_aura" },
    10: "Shielding Storm|Your Storm Soul resistance extends to allies in your aura.",
    14: { name: "Raging Storm", choice: "storm_aura" }
  }, ["Storm Herald"]),
  zealot: subclass("barbarian", "Path of the Zealot", "XGE", {
    3: ["Divine Fury|Your first rage hit each turn deals extra radiant or necrotic damage.", "Warrior of the Gods|Magic that restores you to life needs no material components."],
    6: "Fanatical Focus|Once per rage, reroll a failed saving throw.",
    10: "Zealous Presence|Once per long rest, grant allies advantage on attacks and saves for one round.",
    14: "Rage Beyond Death|While raging, reaching 0 HP does not knock you unconscious, subject to death-save rules."
  }, ["Zealot"]),
  beastbarbarian: subclass("barbarian", "Path of the Beast", "TCE", {
    3: { name: "Form of the Beast", choice: "beast_form" },
    6: "Bestial Soul|Natural weapons become magical and you choose an adaptable movement benefit after rests.",
    10: "Infectious Fury|A natural-weapon hit can force psychic damage or an involuntary attack.",
    14: "Call the Hunt|Empower nearby allies when you rage and gain temporary HP."
  }, ["Beast"]),
  wildmagicbarbarian: subclass("barbarian", "Path of Wild Magic", "TCE", {
    3: ["Magic Awareness|Detect nearby spells and magic items as an action.", "Wild Surge|Roll on the Wild Magic table when entering rage."],
    6: "Bolstering Magic|Grant an attack/check bonus or restore a spell slot.",
    10: "Unstable Backlash|Reaction after damage: reroll your Wild Surge result.",
    14: "Controlled Surge|Roll twice for Wild Surge and choose either result."
  }, ["Wild Magic Barbarian"]),
  giantbarbarian: subclass("barbarian", "Path of the Giant", "BGG", {
    3: ["Giant Power|Learn Giant and a giant-themed cantrip.", "Giant's Havoc|While raging, grow larger, extend reach, and improve thrown attacks."],
    6: "Elemental Cleaver|Imbue a held weapon with elemental damage and returning thrown properties.",
    10: "Mighty Impel|Bonus action: throw a willing creature or a creature that fails a Strength save.",
    14: "Demiurgic Colossus|Improve size, reach, and Elemental Cleaver damage while raging."
  }, ["Giant"]),

  /* BARD */
  lore: subclass("bard", "College of Lore", "PHB", {
    3: ["Bonus Proficiencies|Gain three skill proficiencies.", "Cutting Words|Reaction: spend Bardic Inspiration to reduce another creature's roll."],
    6: "Additional Magical Secrets|Learn two spells from any class.",
    14: "Peerless Skill|Spend Bardic Inspiration to improve your own ability check."
  }, ["Lore"]),
  valor: subclass("bard", "College of Valor", "PHB", {
    3: ["Bonus Proficiencies|Gain medium armor, shields, and martial weapons.", "Combat Inspiration|Allies can spend your inspiration on weapon damage or AC."],
    6: "Extra Attack|Attack twice when you take the Attack action.",
    14: "Battle Magic|After casting a bard spell as an action, make a weapon attack as a bonus action."
  }, ["Valor"]),
  glamour: subclass("bard", "College of Glamour", "XGE", {
    3: ["Mantle of Inspiration|Spend Bardic Inspiration for temporary HP and reaction movement.", "Enthralling Performance|After performing, attempt to charm humanoid listeners."],
    6: "Mantle of Majesty|Assume a majestic appearance and repeatedly cast Command as a bonus action.",
    14: "Unbreakable Majesty|Attackers must save or redirect attacks, and gain disadvantage against your spells."
  }, ["Glamour"]),
  swords: subclass("bard", "College of Swords", "XGE", {
    3: ["Bonus Proficiencies|Gain medium armor and scimitar proficiency.", { name: "Fighting Style", choice: ["swords_fighting_style", "fighting_style"] }, "Blade Flourish|Spend Bardic Inspiration after an Attack action hit for a flourish."],
    6: "Extra Attack|Attack twice when you take the Attack action.",
    14: "Master's Flourish|Use a d6 for Blade Flourish without spending Bardic Inspiration."
  }, ["Swords"]),
  whispers: subclass("bard", "College of Whispers", "XGE", {
    3: ["Psychic Blades|Spend Bardic Inspiration after a weapon hit for psychic damage.", "Words of Terror|Frighten a creature after speaking privately with it."],
    6: "Mantle of Whispers|Capture a humanoid's shadow on death and use it as a disguise with memories.",
    14: "Shadow Lore|Magically blackmail a creature into being charmed by you."
  }, ["Whispers"]),
  eloquence: subclass("bard", "College of Eloquence", "TCE / MOoT", {
    3: ["Silver Tongue|Treat Persuasion and Deception d20 rolls of 9 or lower as 10.", "Unsettling Words|Spend Bardic Inspiration to penalize a creature's next saving throw."],
    6: ["Unfailing Inspiration|A failed inspiration roll is not expended.", "Universal Speech|Allow chosen creatures to understand you temporarily."],
    14: "Infectious Inspiration|After inspiration succeeds, use a reaction to inspire another creature without spending a use."
  }, ["Eloquence"]),
  creation: subclass("bard", "College of Creation", "TCE", {
    3: ["Mote of Potential|Bardic Inspiration creates an extra effect based on how the die is used.", "Performance of Creation|Create a temporary nonmagical item with a value limit."],
    6: "Animating Performance|Animate an item as a dancing companion.",
    14: "Creative Crescendo|Create multiple items and remove most value restrictions."
  }, ["Creation"]),
  spirits: subclass("bard", "College of Spirits", "VRGR", {
    3: ["Guiding Whispers|Learn Guidance with an extended range.", "Spiritual Focus|Use a spiritual object as a focus.", "Tales from Beyond|Spend Bardic Inspiration to channel a random spirit tale."],
    6: ["Spiritual Focus Improvement|Add a die to healing or damage from bard spells cast through the focus.", "Spirit Session|Temporarily learn a divination or necromancy spell with allies."],
    14: "Mystical Connection|Roll twice on the spirit tale table and choose either result."
  }, ["Spirits"]),

  /* CLERIC */
  knowledge: subclass("cleric", "Knowledge Domain", "PHB", {
    1: ["Blessings of Knowledge|Learn two languages and gain expertise in two knowledge skills.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Knowledge of the Ages|Temporarily gain proficiency with a skill or tool.",
    6: "Channel Divinity: Read Thoughts|Read surface thoughts and potentially use Suggestion.",
    8: "Potent Spellcasting|Add WIS modifier to cleric cantrip damage.",
    17: "Visions of the Past|Read recent history from an object or location."
  }, ["Knowledge"]),
  life: subclass("cleric", "Life Domain", "PHB", {
    1: ["Bonus Proficiency|Gain heavy armor proficiency.", "Disciple of Life|Healing spells restore additional HP.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Preserve Life|Distribute a pool of healing among creatures below half HP.",
    6: "Blessed Healer|Healing another creature with a spell also heals you.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra radiant damage; improves at level 14.",
    17: "Supreme Healing|Use maximum values instead of rolling dice for spell healing."
  }, ["Life"]),
  light: subclass("cleric", "Light Domain", "PHB", {
    1: ["Bonus Cantrip|Learn Light.", "Warding Flare|Reaction: impose disadvantage on a visible nearby attacker.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Radiance of the Dawn|Dispel magical darkness and deal radiant damage nearby.",
    6: "Improved Flare|Use Warding Flare to protect a nearby ally.",
    8: "Potent Spellcasting|Add WIS modifier to cleric cantrip damage.",
    17: "Corona of Light|Create sunlight that disadvantages saves against your fire and radiant spells."
  }, ["Light"]),
  nature: subclass("cleric", "Nature Domain", "PHB", {
    1: ["Acolyte of Nature|Learn a druid cantrip and a nature-oriented skill.", "Bonus Proficiency|Gain heavy armor proficiency.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Charm Animals and Plants|Charm nearby beasts and plant creatures.",
    6: "Dampen Elements|Reaction: grant resistance to nearby elemental damage.",
    8: "Divine Strike|Once per turn, a weapon hit deals chosen elemental damage; improves at level 14.",
    17: "Master of Nature|Command creatures currently charmed by your Channel Divinity."
  }, ["Nature"]),
  tempest: subclass("cleric", "Tempest Domain", "PHB", {
    1: ["Bonus Proficiencies|Gain martial weapons and heavy armor.", "Wrath of the Storm|Reaction: damage a nearby attacker a limited number of times.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Destructive Wrath|Use maximum damage for lightning or thunder instead of rolling.",
    6: "Thunderbolt Strike|Push a Large or smaller creature when dealing lightning damage.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra thunder damage; improves at level 14.",
    17: "Stormborn|Gain a flying speed while outdoors and not underground."
  }, ["Tempest"]),
  trickery: subclass("cleric", "Trickery Domain", "PHB", {
    1: ["Blessing of the Trickster|Grant another creature advantage on Stealth checks.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Invoke Duplicity|Create an illusory duplicate that helps deliver spells and grants nearby advantage.",
    6: "Channel Divinity: Cloak of Shadows|Become invisible until the end of your next turn.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra poison damage; improves at level 14.",
    17: "Improved Duplicity|Invoke Duplicity creates four duplicates."
  }, ["Trickery"]),
  war: subclass("cleric", "War Domain", "PHB", {
    1: ["Bonus Proficiencies|Gain martial weapons and heavy armor.", "War Priest|After an Attack action, make a weapon attack as a bonus action a limited number of times.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Guided Strike|Add +10 to one attack roll after seeing the roll.",
    6: "Channel Divinity: War God's Blessing|Reaction: grant +10 to a nearby creature's attack roll.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra weapon damage; improves at level 14.",
    17: "Avatar of Battle|Resistance to nonmagical bludgeoning, piercing, and slashing damage."
  }, ["War"]),
  death: subclass("cleric", "Death Domain", "DMG", {
    1: ["Reaper|Learn a necromancy cantrip that can sometimes target two nearby creatures.", "Bonus Proficiency|Gain martial weapons.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Touch of Death|Add necrotic damage after a melee hit.",
    6: "Inescapable Destruction|Cleric necrotic damage ignores resistance.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra necrotic damage; improves at level 14.",
    17: "Improved Reaper|Single-target necromancy spells can sometimes target two nearby creatures."
  }, ["Death"], { settingOnly: true }),
  arcana: subclass("cleric", "Arcana Domain", "SCAG", {
    1: ["Arcane Initiate|Gain Arcana and two wizard cantrips that count as cleric cantrips.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Arcane Abjuration|Turn certain extraplanar creatures; stronger uses can banish them.",
    6: "Spell Breaker|Healing a creature can end a spell affecting it.",
    8: "Potent Spellcasting|Add WIS modifier to cleric cantrip damage.",
    17: "Arcane Mastery|Add one wizard spell of levels 6–9 to your domain list."
  }, ["Arcana"]),
  forge: subclass("cleric", "Forge Domain", "XGE", {
    1: ["Bonus Proficiencies|Gain heavy armor and smith's tools.", "Blessing of the Forge|After a long rest, empower one nonmagical weapon or armor.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Artisan's Blessing|Conduct a ritual that creates a nonmagical metal item.",
    6: "Soul of the Forge|Gain fire resistance and an AC bonus in heavy armor.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra fire damage; improves at level 14.",
    17: "Saint of Forge and Fire|Gain fire immunity and resistance to nonmagical physical damage in heavy armor."
  }, ["Forge"]),
  grave: subclass("cleric", "Grave Domain", "XGE", {
    1: ["Circle of Mortality|Maximize healing dice for a creature at 0 HP and improve Spare the Dying.", "Eyes of the Grave|Sense undead nearby a limited number of times.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Path to the Grave|Curse a creature to become vulnerable to the next attack's damage.",
    6: "Sentinel at Death's Door|Reaction: turn a nearby critical hit into a normal hit.",
    8: "Potent Spellcasting|Add WIS modifier to cleric cantrip damage.",
    17: "Keeper of Souls|When an enemy dies nearby, heal yourself or another nearby creature."
  }, ["Grave"]),
  order: subclass("cleric", "Order Domain", "TCE / GGtR", {
    1: ["Bonus Proficiency|Gain heavy armor or an additional skill.", "Voice of Authority|An ally targeted by your leveled spell may use a reaction to attack.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Order's Demand|Charm nearby creatures and make them drop held items.",
    6: "Embodiment of the Law|Cast an enchantment spell as a bonus action a limited number of times.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra psychic damage; improves at level 14.",
    17: "Order's Wrath|Mark a creature hit by Divine Strike so an ally's next hit deals extra psychic damage."
  }, ["Order"]),
  peace: subclass("cleric", "Peace Domain", "TCE", {
    1: ["Implement of Peace|Gain proficiency in Insight, Performance, or Persuasion.", "Emboldening Bond|Bond creatures who can add a d4 to one attack, check, or save each turn.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Balm of Peace|Move without provoking and heal creatures you pass near.",
    6: "Protective Bond|A bonded creature can teleport and take damage for another bonded creature.",
    8: "Potent Spellcasting|Add WIS modifier to cleric cantrip damage.",
    17: "Expansive Bond|Increase bond range and grant resistance when taking another's damage."
  }, ["Peace"]),
  twilight: subclass("cleric", "Twilight Domain", "TCE", {
    1: ["Bonus Proficiencies|Gain martial weapons and heavy armor.", "Eyes of Night|Gain very long darkvision and temporarily share it.", "Vigilant Blessing|Grant one creature advantage on its next initiative roll.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Twilight Sanctuary|Create an aura that repeatedly grants temporary HP or ends charm/fright.",
    6: "Steps of Night|Gain temporary flight in dim light or darkness.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra radiant damage; improves at level 14.",
    17: "Twilight Shroud|Allies in Twilight Sanctuary gain half cover."
  }, ["Twilight"]),
  ambition: subclass("cleric", "Ambition Domain", "PSA", {
    1: ["Warding Flare|Impose disadvantage on a nearby attacker.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Invoke Duplicity|Create an illusory duplicate.",
    6: "Channel Divinity: Cloak of Shadows|Become briefly invisible.",
    8: "Potent Spellcasting|Add WIS modifier to cleric cantrip damage.",
    17: "Improved Duplicity|Create multiple duplicates."
  }, ["Ambition"], { settingOnly: true }),
  solidarity: subclass("cleric", "Solidarity Domain", "PSA", {
    1: ["Bonus Proficiency|Gain heavy armor.", "Solidarity's Action|Help an ally attack and make a bonus-action weapon attack.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Preserve Life|Distribute healing among badly wounded creatures.",
    6: "Oketra's Blessing|Your Help action grants an ally an additional attack benefit.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra weapon damage; improves at level 14.",
    17: "Supreme Healing|Use maximum values instead of rolling spell-healing dice."
  }, ["Solidarity"], { settingOnly: true }),
  strengthdomain: subclass("cleric", "Strength Domain", "PSA", {
    1: ["Bonus Proficiency|Gain heavy armor.", "Acolyte of Strength|Learn a druid cantrip and a nature-oriented skill.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Feat of Strength|Gain a large temporary bonus to a Strength check or save.",
    6: "Channel Divinity: Rhonas's Blessing|Grant a nearby creature a temporary attack bonus.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra damage; improves at level 14.",
    17: "Avatar of Battle|Resistance to nonmagical physical weapon damage."
  }, ["Strength Domain", "Strength"], { settingOnly: true }),
  zeal: subclass("cleric", "Zeal Domain", "PSA", {
    1: ["Bonus Proficiencies|Gain martial weapons and heavy armor.", "Priest of Zeal|Make limited bonus-action weapon attacks.", "Domain Spells|Always prepare the domain spell list."],
    2: "Channel Divinity: Consuming Fervor|Use maximum fire or thunder damage instead of rolling.",
    6: "Resounding Strike|A thunder-damage hit can push a Large or smaller creature.",
    8: "Divine Strike|Once per turn, a weapon hit deals extra thunder damage; improves at level 14.",
    17: "Blaze of Glory|When reduced to 0 HP, move and make an attack before falling unconscious."
  }, ["Zeal"], { settingOnly: true }),

  /* DRUID */
  land: subclass("druid", "Circle of the Land", "PHB", {
    2: ["Bonus Cantrip|Learn one additional druid cantrip.", "Natural Recovery|Recover limited spell-slot levels during a short rest once per day.", { name: "Circle Spells", choice: ["circle_land", "land_type", "circle_spells"] }],
    6: "Land's Stride|Move through nonmagical plants and difficult terrain more easily.",
    10: "Nature's Ward|Immune to poison and disease and resistant to charm/fright from elementals and fey.",
    14: "Nature's Sanctuary|Beasts and plants must save before attacking you."
  }, ["Land"]),
  moon: subclass("druid", "Circle of the Moon", "PHB", {
    2: ["Combat Wild Shape|Wild Shape as a bonus action and spend slots to heal while transformed.", "Circle Forms|Use stronger beast forms based on druid level."],
    6: "Primal Strike|Wild Shape attacks count as magical for overcoming resistance and immunity.",
    10: "Elemental Wild Shape|Spend two uses to transform into an air, earth, fire, or water elemental.",
    14: "Thousand Forms|Cast Alter Self at will."
  }, ["Moon", "Circle of Moon"]),
  dreams: subclass("druid", "Circle of Dreams", "XGE", {
    2: "Balm of the Summer Court|Use a pool of d6s to heal and grant temporary HP at range.",
    6: "Hearth of Moonlight and Shadow|During rests, create a concealed sphere that improves allies' vigilance and stealth.",
    10: "Hidden Paths|Bonus action: teleport yourself or an ally a limited number of times.",
    14: "Walker in Dreams|After a short rest, cast Dream, Scrying, or a limited Teleportation Circle."
  }, ["Dreams"]),
  shepherd: subclass("druid", "Circle of the Shepherd", "XGE", {
    2: ["Speech of the Woods|Learn Sylvan and communicate with beasts.", { name: "Spirit Totem", choice: "spirit_totem" }],
    6: "Mighty Summoner|Summoned beasts/fey gain more HP and magical natural weapons.",
    10: "Guardian Spirit|Your Spirit Totem heals summoned beasts and fey within it.",
    14: "Faithful Summons|When incapacitated or reduced to 0 HP, summon protectors without concentration."
  }, ["Shepherd"]),
  spores: subclass("druid", "Circle of Spores", "TCE / GGtR", {
    2: ["Circle Spells|Always prepare the circle spell list.", "Halo of Spores|Reaction: deal necrotic damage to a nearby creature.", "Symbiotic Entity|Spend Wild Shape for temporary HP and improved fungal damage."],
    6: "Fungal Infestation|Reaction: animate a nearby dead humanoid or beast briefly.",
    10: "Spreading Spores|Project your Halo of Spores into a nearby area.",
    14: "Fungal Body|Become immune to several bodily conditions and most critical hits."
  }, ["Spores"]),
  stars: subclass("druid", "Circle of Stars", "TCE", {
    2: ["Star Map|Gain Guidance, Guiding Bolt, and a celestial spellcasting focus.", { name: "Starry Form", choice: "starry_form" }],
    6: "Cosmic Omen|After a long rest, gain a reaction that adds or subtracts a d6 from nearby rolls.",
    10: "Twinkling Constellations|Improve Starry Form and change its constellation each turn.",
    14: "Full of Stars|While in Starry Form, resist bludgeoning, piercing, and slashing damage."
  }, ["Stars"]),
  wildfire: subclass("druid", "Circle of Wildfire", "TCE", {
    2: ["Circle Spells|Always prepare the circle spell list.", "Summon Wildfire Spirit|Spend Wild Shape to summon a fiery spirit companion."],
    6: "Enhanced Bond|Improve fire/healing spells and cast through your spirit's position.",
    10: "Cauterizing Flames|A creature's death can leave a flame that heals or harms.",
    14: "Blazing Revival|When reduced to 0 HP near your spirit, dismiss it to return with half HP."
  }, ["Wildfire"]),

  /* FIGHTER */
  champion: subclass("fighter", "Champion", "PHB", {
    3: "Improved Critical|Weapon attacks score a critical hit on 19–20.",
    7: "Remarkable Athlete|Add half PB to certain physical checks and improve running jumps.",
    10: { name: "Additional Fighting Style", choice: ["additional_fighting_style", "fighter_fighting_style"] },
    15: "Superior Critical|Weapon attacks score a critical hit on 18–20.",
    18: "Survivor|Regain HP each turn while below half HP but above 0."
  }),
  battlemaster: subclass("fighter", "Battle Master", "PHB", {
    3: ["Combat Superiority|Learn maneuvers fueled by superiority dice that recharge on a rest.", { name: "Maneuvers", choice: ["maneuvers", "battle_master_maneuvers"] }, "Student of War|Gain proficiency with one artisan's tool."],
    7: "Know Your Enemy|Observe a creature to compare selected combat capabilities.",
    10: "Improved Combat Superiority|Superiority dice become d10s.",
    15: "Relentless|Regain one superiority die when initiative starts and none remain.",
    18: "Improved Combat Superiority|Superiority dice become d12s."
  }, ["Battle Master"]),
  eldritchknight: subclass("fighter", "Eldritch Knight", "PHB", {
    3: ["Spellcasting|INT-based limited wizard spellcasting.", "Weapon Bond|Bond up to two weapons that cannot easily be disarmed and can be summoned."],
    7: "War Magic|After casting a cantrip as an action, make a weapon attack as a bonus action.",
    10: "Eldritch Strike|A weapon hit gives the target disadvantage on its next save against your spell.",
    15: "Arcane Charge|Teleport when using Action Surge.",
    18: "Improved War Magic|After casting a spell as an action, make a weapon attack as a bonus action."
  }, ["Eldritch Knight"]),
  purpledragonknight: subclass("fighter", "Purple Dragon Knight", "SCAG", {
    3: "Rallying Cry|Second Wind also heals nearby allies who can perceive you.",
    7: "Royal Envoy|Gain Persuasion proficiency and expertise; choose another skill if already proficient.",
    10: "Inspiring Surge|When using Action Surge, a nearby ally can make one weapon attack.",
    15: "Bulwark|Extend Indomitable to a nearby ally who failed the same mental save.",
    18: "Inspiring Surge Improvement|Two allies can attack when you use Inspiring Surge."
  }, ["Banneret"], { settingOnly: true }),
  arcanearcher: subclass("fighter", "Arcane Archer", "XGE", {
    3: ["Arcane Archer Lore|Gain Arcana or Nature and learn Prestidigitation or Druidcraft.", { name: "Arcane Shot", choice: ["arcane_shot_options", "arcane_shots"] }],
    7: ["Magic Arrow|Nonmagical arrows become magical after being fired.", "Curving Shot|Redirect a missed magic-arrow attack as a bonus action."],
    10: "Arcane Shot Option|Learn another Arcane Shot option.",
    15: "Ever-Ready Shot|Regain one Arcane Shot use when initiative starts and none remain.",
    18: "Arcane Shot Improvements|Arcane Shot damage dice increase."
  }, ["Arcane Archer"]),
  cavalier: subclass("fighter", "Cavalier", "XGE", {
    3: ["Bonus Proficiency|Gain a skill or language.", "Born to the Saddle|Gain mounted-combat benefits.", "Unwavering Mark|Mark struck creatures and punish attacks against others."],
    7: "Warding Maneuver|Reaction: add a die to an adjacent creature's AC and grant resistance if the attack still hits.",
    10: "Hold the Line|Creatures provoke when moving within your reach and stop when hit by your opportunity attack.",
    15: "Ferocious Charger|After moving before an attack, knock the target prone on a failed save.",
    18: "Vigilant Defender|Take an opportunity-attack reaction on every creature's turn."
  }),
  samurai: subclass("fighter", "Samurai", "XGE", {
    3: ["Bonus Proficiency|Gain a skill or language.", "Fighting Spirit|Bonus action: gain advantage on weapon attacks and temporary HP."],
    7: "Elegant Courtier|Add WIS to Persuasion and gain Wisdom-save proficiency or another mental save.",
    10: "Tireless Spirit|Regain one Fighting Spirit use when initiative starts and none remain.",
    15: "Rapid Strike|Trade advantage on one attack for an additional attack once per turn.",
    18: "Strength Before Death|Reaction: take an extra turn when reduced to 0 HP before falling unconscious."
  }),
  echoknight: subclass("fighter", "Echo Knight", "EGtW", {
    3: ["Manifest Echo|Bonus action: create an echo used for attacks, movement, and opportunity attacks.", "Unleash Incarnation|Make an additional attack from the echo's position a limited number of times."],
    7: "Echo Avatar|Transfer your senses to the echo and move it far from you.",
    10: "Shadow Martyr|Reaction: teleport the echo into the path of an attack against another creature.",
    15: "Reclaim Potential|When the echo is destroyed, gain temporary HP.",
    18: "Legion of One|Maintain two echoes and regain Unleash Incarnation on initiative when empty."
  }, ["Echo Knight"], { settingOnly: true }),
  psiwarrior: subclass("fighter", "Psi Warrior", "TCE", {
    3: "Psionic Power|Use Psionic Energy dice for protective, telekinetic, and movement effects.",
    7: ["Telekinetic Adept|Gain Psi-Powered Leap and Telekinetic Thrust.", "Psi-Powered Leap|Gain brief flight.", "Telekinetic Thrust|Move or knock prone a target damaged by Psionic Strike."],
    10: "Guarded Mind|Gain psychic resistance and expend a die to end charm or fright.",
    15: "Bulwark of Force|Grant half cover to chosen nearby creatures.",
    18: "Telekinetic Master|Cast Telekinesis and make a bonus-action weapon attack while concentrating."
  }, ["Psi Warrior"]),
  runeknight: subclass("fighter", "Rune Knight", "TCE", {
    3: ["Bonus Proficiencies|Gain smith's tools and learn Giant.", { name: "Rune Carver", choice: ["runes", "rune_carver"] }, "Giant's Might|Bonus action: become Large, gain Strength benefits, and deal extra damage."],
    7: "Runic Shield|Reaction: force an attacker to reroll a nearby attack.",
    10: "Great Stature|Grow taller and improve Giant's Might damage.",
    15: "Master of Runes|Invoke each known rune twice per rest.",
    18: "Runic Juggernaut|Giant's Might can make you Huge with extended reach and more damage."
  }, ["Rune Knight"]),

  /* MONK */
  openhand: subclass("monk", "Way of the Open Hand", "PHB", {
    3: "Open Hand Technique|Flurry hits can knock prone, push, or suppress reactions.",
    6: "Wholeness of Body|Action: regain three times monk level HP once per long rest.",
    11: "Tranquility|After a long rest, gain a Sanctuary effect until it ends normally.",
    17: "Quivering Palm|Spend ki after an unarmed hit to establish potentially lethal vibrations."
  }, ["Open Hand"]),
  shadowmonk: subclass("monk", "Way of Shadow", "PHB", {
    3: "Shadow Arts|Gain Minor Illusion and spend ki to cast several stealth-oriented spells.",
    6: "Shadow Step|Bonus action: teleport between areas of dim light/darkness and gain attack advantage.",
    11: "Cloak of Shadows|Become invisible while in dim light or darkness until its ending conditions occur.",
    17: "Opportunist|Reaction: attack a nearby creature when someone else hits it."
  }, ["Shadow", "Way of the Shadow"]),
  fourelements: subclass("monk", "Way of the Four Elements", "PHB", {
    3: ["Disciple of the Elements|Learn Elemental Attunement and another elemental discipline.", { name: "Elemental Disciplines", choice: ["elemental_disciplines", "disciplines"] }],
    6: "Elemental Discipline|Learn another discipline and may replace one known.",
    11: "Elemental Discipline|Learn another discipline and may replace one known.",
    17: "Elemental Discipline|Learn another discipline and may replace one known."
  }, ["Four Elements"]),
  longdeath: subclass("monk", "Way of the Long Death", "SCAG", {
    3: "Touch of Death|When reducing a nearby creature to 0 HP, gain temporary HP.",
    6: "Hour of Reaping|Action: frighten creatures nearby who can see you.",
    11: "Mastery of Death|Spend 1 ki when reduced to 0 HP to remain at 1 HP.",
    17: "Touch of the Long Death|Spend 1–10 ki to deal scalable necrotic damage after a Constitution save."
  }, ["Long Death"], { settingOnly: true }),
  sunsoul: subclass("monk", "Way of the Sun Soul", "XGE / SCAG reprint", {
    3: "Radiant Sun Bolt|Make ranged radiant spell attacks using Martial Arts and Flurry rules.",
    6: "Searing Arc Strike|After attacking, spend ki to cast Burning Hands as a bonus action.",
    11: "Searing Sunburst|Create a scalable radiant burst at range.",
    17: "Sun Shield|Emit light and use a reaction to deal radiant damage to a nearby attacker."
  }, ["Sun Soul"]),
  drunkenmaster: subclass("monk", "Way of the Drunken Master", "XGE", {
    3: ["Bonus Proficiencies|Gain Performance and brewer's supplies.", "Drunken Technique|Flurry grants Disengage and extra speed."],
    6: ["Tipsy Sway|Stand from prone cheaply and redirect missed melee attacks."],
    11: "Drunkard's Luck|Spend ki to cancel disadvantage on a roll.",
    17: "Intoxicated Frenzy|During Flurry, make up to three additional attacks against different creatures."
  }, ["Drunken Master"]),
  kensei: subclass("monk", "Way of the Kensei", "XGE", {
    3: [{ name: "Path of the Kensei", choice: ["kensei_weapons", "kensei_weapon"] }, "Agile Parry|A qualifying unarmed attack while holding a melee kensei weapon grants +2 AC.", "Kensei's Shot|Bonus action: add damage to ranged kensei-weapon hits.", "Way of the Brush|Gain an artistic tool proficiency."],
    6: ["One with the Blade|Kensei weapons count as magical and gain Deft Strike.", "Deft Strike|Spend ki to add Martial Arts damage after a kensei-weapon hit."],
    11: "Sharpen the Blade|Spend ki to grant a nonmagical kensei weapon an attack/damage bonus.",
    17: "Unerring Accuracy|Reroll one missed monk-weapon attack each turn."
  }, ["Kensei", "Kensai"]),
  astralself: subclass("monk", "Way of the Astral Self", "TCE", {
    3: "Arms of the Astral Self|Spend ki to summon reach-extending spectral arms using Wisdom.",
    6: "Visage of the Astral Self|Summon a spectral visage with enhanced sight and communication.",
    11: "Body of the Astral Self|With arms and visage active, gain deflection and extra martial damage.",
    17: "Awakened Astral Self|Improve AC and attacks while the complete astral self is active."
  }, ["Astral Self"]),
  mercy: subclass("monk", "Way of Mercy", "TCE", {
    3: ["Implements of Mercy|Gain Insight, Medicine, and an herbalism kit.", "Hand of Healing|Spend ki to heal with a touch.", "Hand of Harm|Spend ki after an unarmed hit for necrotic damage."],
    6: "Physician's Touch|Healing can end conditions and harm can inflict poisoned.",
    11: "Flurry of Healing and Harm|Replace Flurry attacks with healing and use harm once without extra ki.",
    17: "Hand of Ultimate Mercy|Spend ki to restore a recently dead creature to life."
  }, ["Mercy"]),
  ascendantdragon: subclass("monk", "Way of the Ascendant Dragon", "FTD", {
    3: ["Draconic Disciple|Gain a draconic language/social benefit and change unarmed damage type.", "Breath of the Dragon|Replace an attack with a scalable elemental breath."],
    6: "Wings Unfurled|When using Step of the Wind, gain temporary flight a limited number of times.",
    11: "Aspect of the Wyrm|Create a draconic aura with fright or elemental resistance benefits.",
    17: "Ascendant Aspect|Improve breath, aura, and gain blindsight."
  }, ["Ascendant Dragon"]),

  /* PALADIN */
  devotion: subclass("paladin", "Oath of Devotion", "PHB", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "devotion_channel_divinity" }],
    7: "Aura of Devotion|You and nearby allies cannot be charmed; radius improves at level 18.",
    15: "Purity of Spirit|Always benefit from Protection from Evil and Good.",
    20: "Holy Nimbus|Assume a radiant form that damages enemies and protects against fiend/undead spells."
  }, ["Devotion"]),
  ancients: subclass("paladin", "Oath of the Ancients", "PHB", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "ancients_channel_divinity" }],
    7: "Aura of Warding|You and nearby allies resist damage from spells; radius improves at level 18.",
    15: "Undying Sentinel|Drop to 1 HP instead of 0 once per long rest and suffer no old-age drawbacks.",
    20: "Elder Champion|Assume a primal form that improves regeneration and spellcasting."
  }, ["Ancients"]),
  vengeance: subclass("paladin", "Oath of Vengeance", "PHB", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "vengeance_channel_divinity" }],
    7: "Relentless Avenger|After an opportunity attack, move up to half speed without provoking.",
    15: "Soul of Vengeance|A creature under Vow of Enmity provokes a reaction attack when it attacks.",
    20: "Avenging Angel|Assume an angelic form with flight and a frightening aura."
  }, ["Vengeance"]),
  oathbreaker: subclass("paladin", "Oathbreaker", "DMG", {
    3: ["Oathbreaker Spells|Always prepare the oathbreaker spell list.", { name: "Channel Divinity", choice: "oathbreaker_channel_divinity" }],
    7: "Aura of Hate|You and nearby fiends/undead add CHA modifier to melee weapon damage; radius improves at level 18.",
    15: "Supernatural Resistance|Resist nonmagical bludgeoning, piercing, and slashing damage.",
    20: "Dread Lord|Create an aura of supernatural darkness and fear with an empowered bonus attack."
  }, ["Oath Breaker"], { settingOnly: true }),
  crown: subclass("paladin", "Oath of the Crown", "SCAG", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "crown_channel_divinity" }],
    7: "Divine Allegiance|Reaction: take damage for a nearby creature.",
    15: "Unyielding Spirit|Advantage on saves against paralysis and stun.",
    20: "Exalted Champion|Gain broad damage resistance and grant allies death-save and Wisdom-save benefits."
  }, ["Crown"], { settingOnly: true }),
  conquest: subclass("paladin", "Oath of Conquest", "XGE", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "conquest_channel_divinity" }],
    7: "Aura of Conquest|Frightened creatures near you have speed 0 and take psychic damage; radius improves at level 18.",
    15: "Scornful Rebuke|Attackers take psychic damage when they hit you.",
    20: "Invincible Conqueror|Temporarily gain resistance, an additional attack, and an expanded critical range."
  }, ["Conquest"]),
  redemption: subclass("paladin", "Oath of Redemption", "XGE", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "redemption_channel_divinity" }],
    7: "Aura of the Guardian|Reaction: take damage for a nearby creature; radius improves at level 18.",
    15: "Protective Spirit|Regain HP at the end of turns while below half HP.",
    20: "Emissary of Redemption|Resist and reflect damage from creatures you have not attacked or harmed."
  }, ["Redemption"]),
  glory: subclass("paladin", "Oath of Glory", "TCE / MOoT", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "glory_channel_divinity" }],
    7: "Aura of Alacrity|Improve your speed and that of allies who start nearby; radius improves at level 18.",
    15: "Glorious Defense|Reaction: add CHA modifier to AC and counterattack if the attack misses.",
    20: "Living Legend|Temporarily gain social advantage, rerolls, and a special attack-miss reaction."
  }, ["Glory"]),
  watchers: subclass("paladin", "Oath of the Watchers", "TCE", {
    3: ["Oath Spells|Always prepare the oath spell list.", { name: "Channel Divinity", choice: "watchers_channel_divinity" }],
    7: "Aura of the Sentinel|You and nearby allies add PB to initiative; radius improves at level 18.",
    15: "Vigilant Rebuke|Reaction: deal force damage when a nearby creature succeeds on a mental save.",
    20: "Mortal Bulwark|Temporarily gain truesight, advantage against extraplanar creatures, and banishing hits."
  }, ["Watchers"]),

  /* RANGER */
  hunter: subclass("ranger", "Hunter", "PHB", {
    3: { name: "Hunter's Prey", choice: "hunters_prey" },
    7: { name: "Defensive Tactics", choice: "defensive_tactics" },
    11: { name: "Multiattack", choice: "ranger_multiattack" },
    15: { name: "Superior Hunter's Defense", choice: "superior_hunters_defense" }
  }),
  beastmaster: subclass("ranger", "Beast Master", "PHB / TCE option", {
    3: ["Ranger's Companion|Gain a beast companion that acts with your commands.", { name: "Primal Companion", summary: "Use a Beast of the Land, Sea, or Sky; replaces Ranger's Companion.", optional: true, replaces: "Ranger's Companion" }, { name: "Companion", choice: ["animal_companion", "primal_companion"] }],
    7: "Exceptional Training|Command the companion with a bonus action and make its attacks magical.",
    11: "Bestial Fury|The companion attacks twice when commanded to attack.",
    15: "Share Spells|Self-targeting ranger spells can also affect the companion."
  }, ["Best Master"]),
  gloomstalker: subclass("ranger", "Gloom Stalker", "XGE", {
    3: ["Gloom Stalker Magic|Learn additional always-known spells.", "Dread Ambusher|Gain initiative, first-turn movement, and an additional first-turn attack.", "Umbral Sight|Gain or improve darkvision and become invisible to darkvision in darkness."],
    7: "Iron Mind|Gain Wisdom-save proficiency or another mental save if already proficient.",
    11: "Stalker's Flurry|Once per turn, reroll a missed weapon attack.",
    15: "Shadowy Dodge|Reaction: impose disadvantage on a visible attack against you."
  }, ["Gloom Stalker"]),
  horizonwalker: subclass("ranger", "Horizon Walker", "XGE", {
    3: ["Horizon Walker Magic|Learn additional always-known spells.", "Detect Portal|Sense the direction and distance of the nearest planar portal.", "Planar Warrior|Bonus action: convert your next hit to force damage and add damage."],
    7: "Ethereal Step|Cast Etherealness as a bonus action for the current turn once per rest.",
    11: "Distant Strike|Teleport before attacks and gain an extra attack when attacking multiple creatures.",
    15: "Spectral Defense|Reaction: resist all damage from one attack that hits you."
  }, ["Horizon Walker"]),
  monsterslayer: subclass("ranger", "Monster Slayer", "XGE", {
    3: ["Monster Slayer Magic|Learn additional always-known spells.", "Hunter's Sense|Learn a creature's defenses a limited number of times.", "Slayer's Prey|Mark a creature for extra once-per-turn weapon damage."],
    7: "Supernatural Defense|Add a die to saves and grapple escapes caused by your marked target.",
    11: "Magic-User's Nemesis|Reaction: attempt to stop a nearby spell or teleport once per rest.",
    15: "Slayer's Counter|Reaction: attack your marked target when it forces a save, potentially causing automatic success."
  }, ["Monster Slayer"]),
  feywanderer: subclass("ranger", "Fey Wanderer", "TCE", {
    3: ["Dreadful Strikes|Deal extra psychic damage to each target once per turn.", "Fey Wanderer Magic|Learn additional spells and a fey gift.", "Otherworldly Glamour|Add WIS to Charisma checks and gain a social skill."],
    7: "Beguiling Twist|Gain charm/fright advantage and redirect a resisted charm/fright effect.",
    11: "Fey Reinforcements|Learn Summon Fey and modify its concentration when cast freely.",
    15: "Misty Wanderer|Cast Misty Step freely several times and bring a willing creature."
  }, ["Fey Wanderer"]),
  swarmkeeper: subclass("ranger", "Swarmkeeper", "TCE", {
    3: ["Gathered Swarm|After a hit, choose extra damage, forced movement, or self-movement.", "Swarmkeeper Magic|Learn Mage Hand and additional always-known spells."],
    7: "Writhing Tide|Bonus action: gain a temporary flying speed.",
    11: "Mighty Swarm|Improve each Gathered Swarm option.",
    15: "Swarming Dispersal|Reaction: resist damage and teleport when damaged."
  }, ["Swarmkeeper"]),
  drakewarden: subclass("ranger", "Drakewarden", "FTD", {
    3: ["Draconic Gift|Learn Draconic and Thaumaturgy.", "Drake Companion|Summon a drake companion with a chosen elemental essence."],
    7: "Bond of Fang and Scale|Improve the drake, ride it, gain resistance, and add elemental weapon damage.",
    11: "Drake's Breath|Use an action for a scalable elemental breath.",
    15: "Perfected Bond|Make the drake Large, improve its bite, and gain a protective reaction."
  }, ["Drakewarden"]),

  /* ROGUE */
  thief: subclass("rogue", "Thief", "PHB", {
    3: ["Fast Hands|Your Cunning Action bonus action can also be used to make a Sleight of Hand check, use thieves' tools to disarm a trap or open a lock, or take the Use an Object action.", "Second-Story Work|Climbing no longer costs extra movement — you climb at your normal speed. When you make a running long jump, the distance you cover increases by a number of feet equal to your Dexterity modifier."],
    9: "Supreme Sneak|You have advantage on Dexterity (Stealth) checks made while you move at no more than half your speed on the same turn.",
    13: "Use Magic Device|You ignore all class, race, and level requirements printed on magic items, letting you activate and use items you'd otherwise be barred from.",
    17: "Thief's Reflexes|At the start of the first round of combat, you can take two turns: one at your normal initiative and a second at your initiative minus 10 (you can't use this second turn if you're surprised). You use this feature only once per combat."
  }),
  assassin: subclass("rogue", "Assassin", "PHB", {
    3: ["Bonus Proficiencies|Gain proficiency with the disguise kit and the poisoner's kit.", "Assassinate|You have advantage on attack rolls against any creature that hasn't taken a turn yet in combat. Additionally, any hit you score against a creature that is surprised is a critical hit."],
    9: "Infiltration Expertise|Given at least 7 days and a small amount of money, you can establish a false identity for yourself, including documentation, established acquaintances, and disguises. You can then assume that identity as if it were your own.",
    13: "Impostor|You can unerringly mimic another person's speech, writing, and behavior after spending at least 3 hours studying these three components, listening to them speak, watching them move, and reading anything written by them. A perceptive creature can tell your imitation is fake with a successful Wisdom (Insight) check against your Charisma (Deception) check.",
    17: "Death Strike|When you hit a creature that is surprised, that creature must make a Constitution saving throw against a DC equal to 8 + your Dexterity modifier + your proficiency bonus. On a failed save, double the damage of your attack against it."
  }),
  arcanetrickster: subclass("rogue", "Arcane Trickster", "PHB", {
    3: ["Spellcasting|You learn to cast wizard spells, using Intelligence as your spellcasting ability. You learn three cantrips (Mage Hand is one of them and doesn't count against the number you know) and a small number of 1st-level wizard spells drawn mostly from the enchantment and illusion schools, gaining more spells and slots as you level, tracked as a limited-progression (third-caster) spellcaster.", "Mage Hand Legerdemain|Your Mage Hand cantrip's spectral hand becomes invisible, and you can use it to stow or retrieve an object in a container worn or carried by another creature, or to pick a lock or disarm a trap remotely, without being noticed if the target fails a Perception check against your spell save DC."],
    9: "Magical Ambush|If you are hidden from a creature when you cast a spell on it, that creature has disadvantage on any saving throw it makes against the spell this turn.",
    13: "Versatile Trickster|As a bonus action, you can direct your Mage Hand's spectral hand to distract a creature within 5 feet of it. Doing so gives you advantage on attack rolls against that creature until the end of the turn.",
    17: "Spell Thief|When a creature casts a spell targeting you, you can use your reaction to force it to make a saving throw against its own spell save DC. On a failure, the spell fails to affect you (though it may still affect other targets) and you steal the knowledge of that spell, able to cast it once yourself in the next 8 hours using your own spellcasting ability without expending a spell slot."
  }, ["Arcane Trickster"]),
  mastermind: subclass("rogue", "Mastermind", "XGE / SCAG reprint", {
    3: ["Master of Intrigue|Gain proficiency with the disguise kit and forgery kit, learn two languages, and can unerringly mimic the dialect and speech patterns of a group after spending at least 1 minute listening to them.", "Master of Tactics|You can use the Help action as a bonus action, and creatures you help attack don't need to be within 5 feet of you — only within 30 feet, and able to see or hear you."],
    9: "Insightful Manipulator|After observing or interacting with another creature for at least 1 minute, you can learn whether its Charisma, Intelligence, or Wisdom score is higher than yours, and whether it's proficient in any of its saving throws.",
    13: "Misdirection|When a creature you can see hits you with an attack, you can use your reaction to redirect that attack to a different creature that is providing you with cover and that you can see, provided that creature is within 5 feet of you and consents to the redirection (a hostile creature is presumed not to).",
    17: "Soul of Deceit|Your mind can't be read by telepathy or other means unless you allow it. You can present false thoughts if read, and magic that would determine if you're lying automatically fails against you unless you choose to let it succeed."
  }),
  swashbuckler: subclass("rogue", "Swashbuckler", "XGE / SCAG reprint", {
    3: ["Fancy Footwork|When you make a melee attack against a creature, that creature can't make an opportunity attack against you for the rest of your turn, whether or not your attack hits.", "Rakish Audacity|Add your Charisma modifier to your initiative rolls. Additionally, you don't need advantage to use Sneak Attack against a target if no other creature is within 5 feet of it — you only need no disadvantage on the attack."],
    9: "Panache|You can spend an action to make a Charisma (Persuasion) check against a nonhostile creature's passive Insight to charm it into regarding you favorably, or against a hostile creature to make it target only you with its next attack (contested by a Wisdom saving throw). Either effect lasts 1 minute or until you or your allies harm the target.",
    13: "Elegant Maneuver|As a bonus action, you gain advantage on the next Dexterity (Acrobatics) or Strength (Athletics) check you make this turn.",
    17: "Master Duelist|If you miss with an attack roll, you can gain advantage on your next attack roll against the same target before the end of your next turn. You can use this feature only once between rests, regaining its use after a short or long rest."
  }),
  inquisitive: subclass("rogue", "Inquisitive", "XGE", {
    3: ["Ear for Deceit|When you make a Wisdom (Insight) check to determine whether a creature is lying, treat any roll on the d20 lower than 8 as an 8.", "Eye for Detail|As a bonus action, you can make a Wisdom (Perception) check to spot a hidden creature or object, or a Intelligence (Investigation) check to uncover a clue from an object or area you can see.", "Insightful Fighting|As a bonus action, choose a creature you can see within 30 feet and make a Wisdom (Insight) check contested by its Charisma (Deception) check. On a success, you gain insight into its combat style; for the next minute you can deal Sneak Attack damage to it once per turn even without advantage, as long as you don't have disadvantage on the attack."],
    9: "Steady Eye|You have advantage on Wisdom (Perception) and Intelligence (Investigation) checks made while you've moved no more than half your speed on the same turn.",
    13: "Unerring Eye|As an action, you can magically sense the presence of illusions, shapechangers in their true form, and objects or effects being used to deceive within 30 feet, unless they're hidden by magic of a spell above a level equal to half your rogue level (rounded down). You can use this a number of times equal to your Wisdom modifier (minimum once), regaining all uses after a long rest.",
    17: "Eye for Weakness|While your Insightful Fighting is active against a target, your Sneak Attack damage against that target increases by 3d6."
  }),
  scout: subclass("rogue", "Scout", "XGE", {
    3: ["Skirmisher|When a creature you can see moves at least 5 feet within 5 feet of you and ends that movement adjacent to you, you can use your reaction to move up to half your speed without provoking opportunity attacks from that creature.", "Survivalist|Gain proficiency in the Nature and Survival skills, and your proficiency bonus is doubled for any ability check you make using either."],
    9: "Superior Mobility|Your walking speed increases by 10 feet. If you have a climbing or swimming speed, that speed also increases by 10 feet.",
    13: "Ambush Master|You have advantage on initiative rolls. Additionally, the first creature you hit during the first round of combat becomes easy prey for your allies: every attack roll made against that target by anyone other than you has advantage until the start of your next turn.",
    17: "Sudden Strike|As a bonus action, you can make one additional weapon attack. Unlike normal Sneak Attack rules, you can deal Sneak Attack damage to a different target with this bonus-action attack than the one you struck on your action this turn, but you still can't deal Sneak Attack damage more than once per turn to the same total."
  }),
  phantom: subclass("rogue", "Phantom", "TCE", {
    3: ["Whispers of the Dead|Whenever you finish a short or long rest, choose one skill or tool proficiency from a set list associated with the recently dead. You gain that proficiency until you next choose this feature again.", "Wails from the Grave|Immediately after you deal Sneak Attack damage, you can expend a use to also deal necrotic damage equal to half your Sneak Attack damage (rounded down) to another creature you can see within 30 feet of the original target. You can do this a number of times equal to your proficiency bonus, regaining all uses after a long rest."],
    9: "Tokens of the Departed|Whenever you reduce a creature to 0 HP or witness a death nearby, you can create a soul trinket (up to a number equal to your proficiency bonus). You can consume a trinket to fuel Wails from the Grave without expending a use, gain advantage on a death saving throw, or ask a lingering spirit a single question it would be willing to answer.",
    13: "Ghost Walk|As a bonus action, you become partially incorporeal for up to 1 hour, a number of times equal to your proficiency bonus per long rest. While it lasts you gain a flying speed equal to your walking speed, can hover, and attacks against you have disadvantage; you can end the effect early as a bonus action.",
    17: "Death's Friend|Your Wails from the Grave necrotic damage equals your full Sneak Attack damage instead of half, and you gain a soul trinket automatically at the end of a long rest."
  }),
  soulknife: subclass("rogue", "Soulknife", "TCE", {
    3: ["Psionic Power|Gain a number of Psionic Energy dice (d6s) equal to twice your proficiency bonus, usable to fuel this subclass's features; they recharge on a short or long rest. You also gain limited telepathy, able to speak mind-to-mind with a creature within 60 feet that shares a language with you.", "Psychic Blades|As a bonus action, you can manifest a pair of spectral blades, one of which you can immediately attack with as part of the same bonus action (finesse, 1d6 psychic damage, thrown with a 60-foot range that returns to your hand). You can spend a Psionic Energy die to increase the damage die of a Psychic Blade attack once per turn."],
    9: "Soul Blades|You gain two new uses for your Psionic Energy dice: Homing Strikes lets you spend a die after missing with a Psychic Blade attack to reroll the attack roll, and Psychic Teleportation lets you spend a die as a bonus action to teleport up to 30 feet to an unoccupied space you can see.",
    13: "Psychic Veil|As an action, you can spend one use (regaining all uses after a long rest, up to your proficiency bonus) to become invisible for up to 1 hour or until you attack, cast a spell, or force a save.",
    17: "Rend Mind|Immediately after you deal Sneak Attack damage to a creature with a Psychic Blade, you can force that creature to make a Wisdom saving throw against your rogue save DC. On a failure, it is stunned until the end of your next turn."
  }, ["Soul Knife"]),

  /* SORCERER */
  draconicbloodline: subclass("sorcerer", "Draconic Bloodline", "PHB", {
    1: [{ name: "Dragon Ancestor", choice: ["dragon_ancestor", "draconic_ancestry"] }, "Draconic Resilience|Increase maximum HP and gain natural AC while unarmored."],
    6: "Elemental Affinity|Add CHA to one matching spell-damage roll and spend a point for temporary resistance.",
    14: "Dragon Wings|Bonus action: manifest or dismiss a flying speed.",
    18: "Draconic Presence|Spend sorcery points for an aura that charms or frightens."
  }, ["Draconic", "Dragon Bloodline"]),
  wildmagicsorcerer: subclass("sorcerer", "Wild Magic", "PHB", {
    1: ["Wild Magic Surge|Casting sorcerer spells can trigger a roll on the Wild Magic Surge table.", "Tides of Chaos|Gain advantage on one attack, check, or save; the DM can recharge it through a surge."],
    6: "Bend Luck|Reaction: spend sorcery points to add or subtract a d4 from another creature's roll.",
    14: "Controlled Chaos|Roll twice on the surge table and choose either result.",
    18: "Spell Bombardment|Once per turn, add another die when a spell-damage die rolls its maximum."
  }, ["Wild Magic Sorcerer"]),
  stormsorcery: subclass("sorcerer", "Storm Sorcery", "XGE / SCAG reprint", {
    1: ["Wind Speaker|Learn Primordial and its dialects.", "Tempestuous Magic|After casting a leveled spell, fly 10 feet as a bonus action without provoking."],
    6: ["Heart of the Storm|Gain lightning/thunder resistance and deal nearby damage when casting those types.", "Storm Guide|Control nearby rain and wind."],
    14: "Storm's Fury|Reaction: after a melee hit, damage and potentially push the attacker.",
    18: "Wind Soul|Gain lightning/thunder immunity, permanent flight, and temporarily share flight."
  }, ["Storm"]),
  divinesoul: subclass("sorcerer", "Divine Soul", "XGE", {
    1: [{ name: "Divine Magic", choice: "divine_affinity" }, "Favored by the Gods|After failing a save or missing an attack, add 2d4 once per rest."],
    6: "Empowered Healing|Spend a sorcery point to reroll healing dice from a nearby spell.",
    14: "Otherworldly Wings|Bonus action: manifest or dismiss a flying speed.",
    18: "Unearthly Recovery|Bonus action: regain half maximum HP once per long rest."
  }, ["Divine Soul"]),
  shadowmagic: subclass("sorcerer", "Shadow Magic", "XGE", {
    1: ["Eyes of the Dark|Gain long darkvision and later cast Darkness with sorcery points and see through it.", "Strength of the Grave|Make a Charisma save to remain at 1 HP when reduced to 0 in eligible circumstances."],
    6: "Hound of Ill Omen|Spend sorcery points to summon a hound that hunts one target and hinders its saves.",
    14: "Shadow Walk|Bonus action: teleport between areas of dim light or darkness.",
    18: "Umbral Form|Spend sorcery points to become shadowy, resistant, and able to move through objects."
  }, ["Shadow Sorcerer", "Shadow"]),
  aberrantmind: subclass("sorcerer", "Aberrant Mind", "TCE", {
    1: ["Psionic Spells|Learn additional, replaceable divination/enchantment spells.", "Telepathic Speech|Create a temporary telepathic link with a nearby creature."],
    6: ["Psionic Sorcery|Cast Psionic Spells with sorcery points and no components except costly materials.", "Psychic Defenses|Gain psychic resistance and advantage against charm/fright."],
    14: "Revelation in Flesh|Spend sorcery points for selectable transformations such as sight, flight, swimming, or squeezing.",
    18: "Warping Implosion|Teleport and pull nearby creatures toward the space you left."
  }, ["Aberrant Mind"]),
  clockworksoul: subclass("sorcerer", "Clockwork Soul", "TCE", {
    1: ["Clockwork Magic|Learn additional, replaceable abjuration/transmutation spells.", "Restore Balance|Reaction: cancel advantage or disadvantage nearby a limited number of times."],
    6: "Bastion of Law|Spend sorcery points to create a ward of d8s that reduces damage.",
    14: "Trance of Order|Bonus action: enter a state that prevents low attack/check/save rolls and cancels advantage against you.",
    18: "Clockwork Cavalcade|Summon spirits that restore HP, repair objects, and end nearby spells."
  }, ["Clockwork Soul"]),
  lunarsorcery: subclass("sorcerer", "Lunar Sorcery", "SotDQ", {
    1: [{ name: "Lunar Embodiment", choice: ["lunar_phase", "lunar_embodiment"] }, "Moon Fire|Learn Sacred Flame and optionally target two adjacent creatures."],
    6: ["Lunar Boons|Your current lunar phase discounts sorcery-point Metamagic for associated spell schools.", "Waxing and Waning|Spend a sorcery point to change lunar phase as a bonus action."],
    14: "Lunar Empowerment|Your current phase grants a defensive or skill benefit.",
    18: "Lunar Phenomenon|Changing phase can unleash a powerful phase-specific effect."
  }, ["Lunar"], { settingOnly: true }),
  pyromancer: subclass("sorcerer", "Pyromancer", "PSK", {
    1: "Heart of Fire|Casting a leveled fire spell deals fire damage to nearby creatures.",
    6: "Fire in the Veins|Gain fire resistance and make your fire spells ignore resistance.",
    14: "Pyromancer's Fury|Reaction: damage a nearby creature that hits you in melee.",
    18: "Fiery Soul|Gain fire immunity and treat fire immunity as resistance for your spells."
  }, ["Pyromancy"], { settingOnly: true }),

  /* WARLOCK */
  archfey: subclass("warlock", "The Archfey", "PHB", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Fey Presence|Once per rest, charm or frighten creatures in a nearby cube."],
    6: "Misty Escape|Reaction after damage: turn invisible and teleport once per rest.",
    10: "Beguiling Defenses|Immune to charm and can turn a charm attempt back on its source.",
    14: "Dark Delirium|Once per rest, charm or frighten a creature in an illusory realm."
  }, ["Archfey"]),
  fiend: subclass("warlock", "The Fiend", "PHB", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Dark One's Blessing|Gain temporary HP when reducing a hostile creature to 0 HP."],
    6: "Dark One's Own Luck|Add a d10 to an ability check or save once per rest.",
    10: "Fiendish Resilience|After a rest, choose one damage resistance subject to bypass rules.",
    14: "Hurl Through Hell|After a hit, send a creature through a horrific plane for one round and psychic damage."
  }, ["Fiend"]),
  greatoldone: subclass("warlock", "The Great Old One", "PHB", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Awakened Mind|Communicate telepathically with nearby creatures that know a language."],
    6: "Entropic Ward|Reaction: impose disadvantage on an attack and gain advantage if it misses.",
    10: "Thought Shield|Thoughts cannot be read; gain psychic resistance and reflect psychic damage.",
    14: "Create Thrall|Charm an incapacitated humanoid and communicate with it telepathically at any distance."
  }, ["Great Old One", "GOO"]),
  undying: subclass("warlock", "The Undying", "SCAG", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Among the Dead|Learn Spare the Dying, gain disease advantage, and hinder undead attacks against you."],
    6: "Defy Death|Regain HP after succeeding on a death save or stabilizing with Spare the Dying.",
    10: "Undying Nature|No air, food, drink, or sleep needed and age very slowly.",
    14: "Indestructible Life|Bonus action: regain HP and reattach a severed body part once per rest."
  }, ["Undying"], { settingOnly: true }),
  celestial: subclass("warlock", "The Celestial", "XGE", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Bonus Cantrips|Learn Light and Sacred Flame.", "Healing Light|Use a d6 pool to heal at range as a bonus action."],
    6: "Radiant Soul|Gain radiant resistance and add CHA to one fire/radiant spell damage roll.",
    10: "Celestial Resilience|After rests, grant yourself and allies temporary HP.",
    14: "Searing Vengeance|When making a death save, instead stand up, heal, damage and blind nearby enemies once per rest."
  }, ["Celestial"]),
  hexblade: subclass("warlock", "The Hexblade", "XGE", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Hexblade's Curse|Bonus action: curse one target for damage, expanded criticals, and healing on death.", "Hex Warrior|Gain medium armor, shields, martial weapons, and use CHA with one qualifying weapon."],
    6: "Accursed Specter|Raise the spirit of a slain humanoid as a temporary specter.",
    10: "Armor of Hexes|A cursed target's successful attack can be negated on a d6 roll.",
    14: "Master of Hexes|Move Hexblade's Curse to another creature when its target dies."
  }, ["Hexblade"]),
  fathomless: subclass("warlock", "The Fathomless", "TCE", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Tentacle of the Deeps|Summon a tentacle as a bonus action to attack and slow.", "Gift of the Sea|Gain swimming speed and underwater breathing."],
    6: ["Oceanic Soul|Gain cold resistance and underwater speech comprehension.", "Guardian Coil|Reaction: use your tentacle to reduce nearby damage."],
    10: "Grasping Tentacles|Learn Evard's Black Tentacles, cast it freely once, and improve concentration/durability.",
    14: "Fathomless Plunge|Teleport yourself and allies to or near a body of water once per rest."
  }, ["Fathomless"]),
  genie: subclass("warlock", "The Genie", "TCE", {
    1: [{ name: "Expanded Spell List", choice: ["genie_kind", "genie_patron"] }, "Genie's Vessel|Use a vessel for extra damage and a small extradimensional refuge."],
    6: "Elemental Gift|Gain a patron damage resistance and temporary flight.",
    10: "Sanctuary Vessel|Bring allies into the vessel for a short rest with improved recovery; vessel entry can rescue you.",
    14: "Limited Wish|Request the effect of a qualifying spell without normal requirements, followed by a recovery period."
  }, ["Genie"]),
  undead: subclass("warlock", "The Undead", "VRGR", {
    1: ["Expanded Spell List|Add patron spells to the warlock spell options.", "Form of Dread|Bonus action: transform for temporary HP, fright effects, and fright immunity."],
    6: "Grave Touched|No air needed; change one attack's damage to necrotic and improve it while transformed.",
    10: "Necrotic Husk|Gain necrotic resistance/immunity in form and avoid dropping to 0 with an explosion.",
    14: "Spirit Projection|Project your spirit with flight, resistances, altered spellcasting, and healing from necrotic damage."
  }, ["Undead"]),

  /* WIZARD */
  abjuration: subclass("wizard", "School of Abjuration", "PHB", {
    2: ["Abjuration Savant|Copy abjuration spells into your spellbook faster and cheaper.", "Arcane Ward|Casting abjuration creates a damage-absorbing ward."],
    6: "Projected Ward|Reaction: let your ward absorb damage to a nearby creature.",
    10: "Improved Abjuration|Add PB to ability checks made as part of abjuration spells.",
    14: "Spell Resistance|Advantage on saves against spells and resistance to spell damage."
  }, ["Abjuration"]),
  conjuration: subclass("wizard", "School of Conjuration", "PHB", {
    2: ["Conjuration Savant|Copy conjuration spells faster and cheaper.", "Minor Conjuration|Create a temporary nonmagical object in your hand or nearby."],
    6: "Benign Transposition|Teleport or exchange places with a willing nearby creature.",
    10: "Focused Conjuration|Damage cannot break concentration on conjuration spells.",
    14: "Durable Summons|Creatures summoned or created by your conjuration spells gain temporary HP."
  }, ["Conjuration"]),
  divination: subclass("wizard", "School of Divination", "PHB", {
    2: ["Divination Savant|Copy divination spells faster and cheaper.", "Portent|After a long rest, record d20 rolls and substitute them for nearby rolls."],
    6: "Expert Divination|Casting a leveled divination spell recovers a lower-level spell slot.",
    10: { name: "The Third Eye", choice: "third_eye" },
    14: "Greater Portent|Roll three Portent dice instead of two."
  }, ["Divination"]),
  enchantment: subclass("wizard", "School of Enchantment", "PHB", {
    2: ["Enchantment Savant|Copy enchantment spells faster and cheaper.", "Hypnotic Gaze|Action: charm and incapacitate a nearby creature while maintaining your gaze."],
    6: "Instinctive Charm|Reaction: redirect a nearby attack to another target.",
    10: "Split Enchantment|Single-target enchantment spells can target a second creature.",
    14: "Alter Memories|Make a charmed creature unaware of being charmed and potentially erase memories."
  }, ["Enchantment"]),
  evocation: subclass("wizard", "School of Evocation", "PHB", {
    2: ["Evocation Savant|Copy evocation spells faster and cheaper.", "Sculpt Spells|Protect chosen creatures from your evocation spell areas."],
    6: "Potent Cantrip|Targets that save against your damaging cantrips still take half damage.",
    10: "Empowered Evocation|Add INT modifier to one wizard evocation damage roll.",
    14: "Overchannel|Maximize damage from a low-level wizard spell, with escalating self-damage on repeated uses."
  }, ["Evocation"]),
  illusion: subclass("wizard", "School of Illusion", "PHB", {
    2: ["Illusion Savant|Copy illusion spells faster and cheaper.", "Improved Minor Illusion|Learn Minor Illusion and create sound plus image together."],
    6: "Malleable Illusions|Change the nature of an ongoing illusion using its normal parameters.",
    10: "Illusory Self|Reaction: create a duplicate that causes an attack to miss.",
    14: "Illusory Reality|Temporarily make one nonmagical part of an illusion real and harmless."
  }, ["Illusion"]),
  necromancy: subclass("wizard", "School of Necromancy", "PHB", {
    2: ["Necromancy Savant|Copy necromancy spells faster and cheaper.", "Grim Harvest|Once per turn, recover HP after killing with a leveled spell."],
    6: "Undead Thralls|Improve Animate Dead and undead created by your necromancy spells.",
    10: "Inured to Undeath|Gain necrotic resistance and resist maximum-HP reduction.",
    14: "Command Undead|Attempt to place an undead creature under your control."
  }, ["Necromancy"]),
  transmutation: subclass("wizard", "School of Transmutation", "PHB", {
    2: ["Transmutation Savant|Copy transmutation spells faster and cheaper.", "Minor Alchemy|Temporarily transform one common material into another."],
    6: [{ name: "Transmuter's Stone", choice: "transmuters_stone" }],
    10: "Shapechanger|Add Polymorph to your spellbook and cast it on yourself freely for limited forms.",
    14: { name: "Master Transmuter", choice: "master_transmuter" }
  }, ["Transmutation"]),
  bladesinging: subclass("wizard", "Bladesinging", "TCE / SCAG reprint", {
    2: ["Training in War and Song|Gain light armor, one one-handed weapon, and Performance proficiency.", "Bladesong|Bonus action: gain mobility, AC, concentration, and Dexterity benefits a limited number of times."],
    6: "Extra Attack|Attack twice and optionally replace one attack with a cantrip.",
    10: "Song of Defense|Spend a spell slot to reduce damage while Bladesong is active.",
    14: "Song of Victory|Add INT modifier to melee weapon damage while Bladesong is active."
  }, ["Blade Singer", "Bladesinger"]),
  warmagic: subclass("wizard", "War Magic", "XGE", {
    2: ["Arcane Deflection|Reaction: gain AC against one attack or a save bonus, then restrict next-turn spellcasting.", "Tactical Wit|Add INT modifier to initiative."],
    6: "Power Surge|Store dispelled/countered magic and spend surges for extra force damage.",
    10: "Durable Magic|Gain AC and save bonuses while concentrating on a spell.",
    14: "Deflecting Shroud|Arcane Deflection also deals force damage to nearby chosen creatures."
  }, ["War Magic"]),
  chronurgy: subclass("wizard", "Chronurgy Magic", "EGtW", {
    2: ["Chronal Shift|Reaction: force a nearby creature to reroll a roll a limited number of times.", "Temporal Awareness|Add INT modifier to initiative."],
    6: "Momentary Stasis|Action: incapacitate and immobilize a creature until an ending condition occurs.",
    10: "Arcane Abeyance|Store a low-level spell in a bead for another creature to release.",
    14: "Convergent Future|Reaction: replace a nearby roll with the minimum success/failure result and gain exhaustion."
  }, ["Chronurgy", "Chronurgist"], { settingOnly: true }),
  graviturgy: subclass("wizard", "Graviturgy Magic", "EGtW", {
    2: "Adjust Density|Action: alter a creature/object's weight, affecting speed and physical checks.",
    6: "Gravity Well|Move a spell target after hitting it or it fails a save.",
    10: "Violent Attraction|Reaction: increase a nearby hit or falling damage.",
    14: "Event Horizon|Action: create an aura that slows and damages creatures, maintained with bonus actions."
  }, ["Graviturgy", "Graviturgist"], { settingOnly: true }),
  scribes: subclass("wizard", "Order of Scribes", "TCE", {
    2: ["Wizardly Quill|Create a magical quill that speeds copying and erases its writing.", "Awakened Spellbook|Use the book as a focus, change damage types, and cast rituals normally without added time."],
    6: "Manifest Mind|Manifest the spellbook's mind to scout and originate spells a limited number of times.",
    10: "Master Scrivener|Create a boosted temporary spell scroll after a long rest.",
    14: "One with the Word|Gain Arcana advantage and sacrifice spellbook spells to prevent damage."
  }, ["Scribes", "Order of the Scribes"])
};

/* =========================================================
   OFFICIAL LEGACY RACES / LINEAGES

   A named later reprint is normally an alias of one entry.
   Where a reprint materially changes choices, a selectable
   variant entry is provided instead of applying both versions.
   ========================================================= */

const STANDARD_RACES = {
  dwarf: ancestry("Dwarf", "PHB", [
    "Darkvision|Darkvision 60 ft.",
    "Dwarven Resilience|Advantage against poison and resistance to poison damage.",
    "Dwarven Combat Training|Legacy weapon-training proficiencies.",
    "Tool Proficiency|Choose smith's tools, brewer's supplies, or mason's tools.",
    "Stonecunning|Double PB on qualifying History checks about stonework."
  ]),
  elf: ancestry("Elf", "PHB", [
    "Darkvision|Darkvision 60 ft.", "Keen Senses|Gain Perception proficiency.",
    "Fey Ancestry|Advantage against charm; magic cannot put you to sleep.", "Trance|Complete a long rest through a 4-hour trance under legacy rules."
  ]),
  halfling: ancestry("Halfling", "PHB", [
    "Lucky|Reroll a natural 1 on an attack, check, or save.", "Brave|Advantage against fright.",
    "Halfling Nimbleness|Move through spaces occupied by larger creatures."
  ]),
  human: ancestry("Human", "PHB", ["Extra Language|Know one additional language."], ["Standard Human"]),
  dragonborn: ancestry("Dragonborn", "PHB", [
    { name: "Draconic Ancestry", choice: ["draconic_ancestry", "dragon_ancestor"] },
    feature("Breath Weapon", 1, "Use an action for an ancestry-shaped elemental breath; recharges on a short or long rest.", { scaling: [
      { level: 1, text: "Damage: 2d6." }, { level: 6, text: "3d6." }, { level: 11, text: "4d6." }, { level: 16, text: "5d6." }
    ]}),
    "Damage Resistance|Resist the damage type associated with your draconic ancestry."
  ], ["PHB Dragonborn", "Legacy Dragonborn"]),
  gnome: ancestry("Gnome", "PHB", [
    "Darkvision|Darkvision 60 ft.", "Gnome Cunning|Advantage on INT, WIS, and CHA saves against magic."
  ]),
  halfelf: ancestry("Half-Elf", "PHB", [
    "Darkvision|Darkvision 60 ft.", "Fey Ancestry|Advantage against charm; magic cannot put you to sleep.",
    "Skill Versatility|Gain proficiency in two chosen skills."
  ], ["Half Elf"]),
  halforc: ancestry("Half-Orc", "PHB", [
    "Darkvision|Darkvision 60 ft.", "Menacing|Gain Intimidation proficiency.",
    "Relentless Endurance|Once per long rest, drop to 1 HP instead of 0 when not killed outright.",
    "Savage Attacks|Roll one additional weapon die on a melee weapon critical hit."
  ], ["Half Orc"]),
  tiefling: ancestry("Tiefling", "PHB", [
    "Darkvision|Darkvision 60 ft.", "Hellish Resistance|Resist fire damage.",
    "Infernal Legacy|Learn Thaumaturgy; gain Hellish Rebuke at level 3 and Darkness at level 5."
  ], ["Asmodeus Tiefling"]),

  aarakocra: ancestry("Aarakocra", "EEPC / MPMM reprint", [
    "Flight|Gain a flying speed, subject to the selected printing's armor restriction.", "Talons|Natural slashing weapon.", "Wind Caller|MPMM version can cast Gust of Wind at level 3."
  ]),
  aasimar: ancestry("Aasimar", "VGM", [
    "Darkvision|Darkvision 60 ft.", "Celestial Resistance|Resist necrotic and radiant damage.",
    "Healing Hands|Action: restore level-based HP once per long rest.", "Light Bearer|Know the Light cantrip."
  ], ["Legacy Aasimar"]),
  astralelf: ancestry("Astral Elf", "AAG", [
    "Darkvision|Darkvision 60 ft.", "Fey Ancestry|Advantage against charm.", "Astral Fire|Choose a cantrip.",
    "Starlight Step|Teleport as a bonus action PB times per long rest.", "Astral Trance|Trance and change selected proficiencies after it."
  ]),
  autognome: ancestry("Autognome", "AAG", [
    "Armored Casing|Base AC is 13 + DEX while unarmored.", "Built for Success|Add a d4 to a failed roll PB times per long rest.",
    "Healing Machine|Certain healing magic affects you despite Construct type.", "Mechanical Nature|Gain several Construct-related resistances and immunities.",
    "Sentry's Rest|Remain conscious during a 6-hour inactive long rest.", "Specialized Design|Gain two tool proficiencies."
  ]),
  bugbear: ancestry("Bugbear", "VGM / MPMM reprint", [
    "Darkvision|Darkvision 60 ft.", "Fey Ancestry|MPMM version has advantage against charm.", "Long-Limbed|Extend melee reach on your turn.",
    "Powerful Build|Count as one size larger for carrying and lifting.", "Sneaky|Gain Stealth proficiency and fit through Small spaces in the MPMM version.",
    "Surprise Attack|Deal extra damage to a creature that has not acted, subject to the selected printing."
  ]),
  centaur: ancestry("Centaur", "GGtR / MPMM reprint", [
    "Fey|Creature type is Fey in the later printing.", "Charge|After moving straight toward a target and hitting, make a bonus-action hoof attack.",
    "Equine Build|Count as larger for carrying but climb with extra movement.", "Hooves|Natural bludgeoning weapon.",
    "Natural Affinity|Gain a nature-related skill proficiency."
  ]),
  changeling: ancestry("Changeling", "ERLW / MPMM reprint", [
    "Shapechanger|Action: change appearance and voice while retaining game statistics.", "Changeling Instincts|Gain two social skill proficiencies."
  ]),
  customlineage: ancestry("Custom Lineage", "TCE", [
    { name: "Variable Trait", choice: "custom_lineage_trait" }, { name: "Feat", choice: "feat" },
    "Variable Trait|Choose darkvision or one skill proficiency."
  ], ["Custom Origin", "Custom Ancestry"]),
  fairy: ancestry("Fairy", "WBtW / MPMM", [
    "Fairy Magic|Know Druidcraft; gain Faerie Fire at level 3 and Enlarge/Reduce at level 5.",
    "Flight|Gain a flying speed while not wearing medium or heavy armor."
  ]),
  firbolg: ancestry("Firbolg", "VGM / MPMM reprint", [
    "Firbolg Magic|Cast Disguise Self and Detect Magic with printing-specific recharge.", "Hidden Step|Bonus action: become briefly invisible.",
    "Powerful Build|Count as one size larger for carrying and lifting.", "Speech of Beast and Leaf|Communicate in a limited way with beasts and plants."
  ]),
  giff: ancestry("Giff", "AAG", [
    "Astral Spark|Deal extra force damage with a simple or martial weapon PB times per long rest.",
    "Firearms Mastery|Gain firearm benefits without normal loading and long-range penalties.", "Hippo Build|Gain Strength advantage and count as larger for carrying."
  ]),
  genasi: ancestry("Genasi", "EEPC / MPMM reprint", [
    "Elemental Legacy|Choose Air, Earth, Fire, or Water; the selected lineage supplies its elemental traits."
  ], ["Elemental Genasi"]),
  gith: ancestry("Gith", "MToF", ["Decadent Mastery|Gith subrace training and psionics are provided by the selected gith lineage."], ["Legacy Gith"]),
  goblin: ancestry("Goblin", "VGM / MPMM reprint", [
    "Darkvision|Darkvision 60 ft.", "Fey Ancestry|MPMM version has advantage against charm.", "Fury of the Small|Deal extra damage to a larger creature; scaling depends on printing.",
    "Nimble Escape|Disengage or Hide as a bonus action."
  ]),
  goliath: ancestry("Goliath", "EEPC / VGM / MPMM reprint", [
    "Natural Athlete|Gain Athletics proficiency.", "Stone's Endurance|Reaction: reduce damage; die/recharge depends on printing.",
    "Powerful Build|Count as one size larger for carrying and lifting.", "Mountain Born|Adapted to high altitude and cold; later version has cold resistance."
  ]),
  grung: ancestry("Grung", "OGA", [
    "Arboreal Alertness|Gain Perception proficiency.", "Amphibious|Breathe air and water.", "Poison Immunity|Immune to poison damage and condition.",
    "Poisonous Skin|Contact and piercing attacks can expose creatures to poison.", "Standing Leap|Long and high jumps need no running start.",
    "Water Dependency|Failure to immerse daily causes exhaustion."
  ], [], { settingOnly: true }),
  hadozee: ancestry("Hadozee", "AAG", [
    "Dexterous Feet|Manipulate objects and perform certain interactions with your feet.", "Glide|Use membranes to glide and reduce falling damage.",
    "Hadozee Resilience|Bonus action: roll a Hit Die to reduce damage PB times per long rest."
  ]),
  harengon: ancestry("Harengon", "WBtW / MPMM", [
    "Hare-Trigger|Add PB to initiative.", "Leporine Senses|Gain Perception proficiency.",
    "Lucky Footwork|Reaction: add a d4 to a failed Dexterity save.", "Rabbit Hop|Bonus action: jump without provoking PB times per long rest."
  ]),
  hobgoblin: ancestry("Hobgoblin", "VGM / MPMM reprint", [
    "Darkvision|Darkvision 60 ft.", "Fey Ancestry|MPMM version has advantage against charm.",
    "Fey Gift|MPMM version improves the Help action as a bonus action.", "Saving Face / Fortune from the Many|Add a bonus based on nearby allies after a failed roll."
  ]),
  kalashtar: ancestry("Kalashtar", "ERLW", [
    "Dual Mind|Advantage on Wisdom saves.", "Mental Discipline|Resist psychic damage.", "Mind Link|Telepathically communicate and temporarily enable replies.",
    "Severed from Dreams|Immune to magical sleep and dreams, with alternate dream interaction."
  ], [], { settingOnly: true }),
  kender: ancestry("Kender", "SotDQ", [
    "Fearless|Advantage against fright and can end the condition after a failed save once per long rest.",
    "Kender Aptitude|Choose a skill proficiency.", "Taunt|Bonus action: hinder a nearby creature that fails a Wisdom save."
  ], [], { settingOnly: true }),
  kenku: ancestry("Kenku", "VGM / MPMM reprint", [
    "Expert Duplication / Kenku Recall|Gain copying or skill benefits depending on printing.", "Kenku Training|Gain selected skill proficiencies.",
    "Mimicry|Accurately imitate sounds and voices."
  ]),
  kobold: ancestry("Kobold", "VGM / MPMM reprint", [
    "Darkvision|Darkvision 60 ft.", "Draconic Cry / Grovel, Cower, and Beg|Bonus action: help allies attack nearby enemies; rules depend on printing.",
    "Kobold Legacy|MPMM version grants a selectable draconic legacy.", "Pack Tactics and Sunlight Sensitivity|These appear only in the VGM printing."
  ]),
  leonin: ancestry("Leonin", "MOoT", [
    "Darkvision|Darkvision 60 ft.", "Claws|Natural slashing weapon.", "Hunter's Instincts|Gain a selected physical or perception skill.",
    "Daunting Roar|Bonus action: frighten nearby creatures once per rest."
  ], [], { settingOnly: true }),
  lizardfolk: ancestry("Lizardfolk", "VGM / MPMM reprint", [
    "Bite|Natural piercing weapon.", "Hold Breath|Hold breath for 15 minutes.", "Hunter's Lore / Nature's Intuition|Gain selected nature skills.",
    "Natural Armor|Base AC is 13 + DEX while unarmored.", "Hungry Jaws|Bonus-action bite grants temporary HP; recharge depends on printing."
  ]),
  locathah: ancestry("Locathah", "LR", [
    "Natural Armor|Base AC is 12 + DEX while unarmored.", "Observant and Athletic|Gain Athletics and Perception proficiency.",
    "Leviathan Will|Advantage against several disabling conditions.", "Limited Amphibiousness|Must be submerged periodically to avoid suffocation."
  ], [], { settingOnly: true }),
  loxodon: ancestry("Loxodon", "GGtR", [
    "Powerful Build|Count as one size larger for carrying and lifting.", "Loxodon Serenity|Advantage against charm and fright.",
    "Natural Armor|Base AC is 12 + CON while unarmored.", "Trunk|Use your trunk for smell and limited manipulation/grappling.", "Keen Smell|Advantage on smell-based checks."
  ], [], { settingOnly: true }),
  minotaur: ancestry("Minotaur", "GGtR / MPMM reprint", [
    "Horns|Natural piercing weapon.", "Goring Rush|After Dashing, make a bonus-action horn attack.",
    "Hammering Horns|After an Attack action hit, shove a nearby creature as a bonus action.", "Labyrinthine Recall|Legacy Ravnica version recalls paths perfectly.",
    "Imposing Presence|Gain Intimidation or Persuasion proficiency."
  ]),
  orc: ancestry("Orc", "VGM / ERLW / MPMM reprint", [
    "Adrenaline Rush / Aggressive|Move quickly as a bonus action; later printing grants temporary HP.", "Darkvision|Darkvision 60 ft.",
    "Powerful Build|Count as one size larger for carrying and lifting.", "Relentless Endurance|MPMM version can drop to 1 HP instead of 0 once per long rest."
  ]),
  owlin: ancestry("Owlin", "SCC", [
    "Darkvision|Darkvision 120 ft.", "Flight|Gain a flying speed while wearing light or no armor.", "Silent Feathers|Gain Stealth proficiency."
  ], [], { settingOnly: true }),
  plasmoid: ancestry("Plasmoid", "AAG", [
    "Amorphous|Squeeze through tiny openings and gain grapple-escape advantage.", "Darkvision|Darkvision 60 ft.",
    "Hold Breath|Hold breath for 1 hour.", "Natural Resilience|Resist acid and poison and gain poison/disease advantages.",
    "Shape Self|Reshape your body and form simple pseudopods."
  ]),
  satyr: ancestry("Satyr", "MOoT / MPMM reprint", [
    "Fey|Creature type is Fey.", "Ram|Natural bludgeoning weapon.", "Magic Resistance|Advantage on saves against spells; wording varies by printing.",
    "Mirthful Leaps|Add a d8 to jump distance.", "Reveler|Gain Performance, Persuasion, and an instrument proficiency in the legacy version."
  ]),
  shifter: ancestry("Shifter", "ERLW", [
    "Darkvision|Darkvision 60 ft.", "Keen Senses|Gain Perception proficiency.", "Shifting|Bonus action: gain temporary HP and a subrace benefit once per rest."
  ], ["Legacy Shifter"], { settingOnly: true }),
  simichybrid: ancestry("Simic Hybrid", "GGtR", [
    "Darkvision|Darkvision 60 ft.", { name: "Animal Enhancement", choice: "animal_enhancements" }
  ], ["Simic"], { settingOnly: true }),
  tabaxi: ancestry("Tabaxi", "VGM / MPMM reprint", [
    "Darkvision|Darkvision 60 ft.", "Feline Agility|Double speed for a turn, recharging after a turn with no movement.",
    "Cat's Claws|Gain a climbing speed and natural slashing weapon.", "Cat's Talent|Gain Perception and Stealth proficiency."
  ]),
  threekreen: ancestry("Thri-kreen", "AAG", [
    "Chameleon Carapace|Natural AC and advantage on hiding after changing coloration.", "Darkvision|Darkvision 60 ft.",
    "Secondary Arms|Two smaller arms manipulate light objects and weapons.", "Sleepless|No sleep required and remain conscious during long rests.",
    "Thri-kreen Telepathy|Communicate telepathically with willing nearby creatures."
  ], ["Thri Kreen"]),
  tortle: ancestry("Tortle", "TP / MPMM reprint", [
    "Claws|Natural slashing weapon.", "Hold Breath|Hold breath for 1 hour.", "Natural Armor|Shell provides base AC 17 but prevents armor benefits.",
    "Shell Defense|Withdraw into your shell for defense with movement/action restrictions.", "Survival Instinct|Gain Survival proficiency."
  ]),
  triton: ancestry("Triton", "VGM / MPMM reprint", [
    "Amphibious|Breathe air and water.", "Control Air and Water|Gain Fog Cloud, Gust of Wind, and Water Walk at increasing levels.",
    "Darkvision|Later printings grant darkvision 60 ft.", "Emissary of the Sea|Communicate simple ideas with water-breathing beasts.",
    "Guardian of the Depths|Resist cold and ignore deep-water environmental drawbacks."
  ]),
  vedalken: ancestry("Vedalken", "GGtR", [
    "Vedalken Dispassion|Advantage on INT, WIS, and CHA saves.", "Tireless Precision|Gain a skill and tool proficiency with an added d4.",
    "Partially Amphibious|Breathe underwater for 1 hour."
  ], [], { settingOnly: true }),
  verdan: ancestry("Verdan", "AI", [
    "Black Blood Healing|Reroll 1–2 results on Hit Dice healing.", "Limited Telepathy|Telepathically communicate with a nearby creature that knows a language.",
    "Persuasive|Gain Persuasion proficiency.", "Telepathic Insight|Advantage on WIS and CHA saves.", "Growth|Become Medium at level 5."
  ], [], { settingOnly: true }),
  warforged: ancestry("Warforged", "ERLW", [
    "Constructed Resilience|Gain poison, disease, sleep, food, drink, and breathing benefits.", "Sentry's Rest|Remain aware during a 6-hour inactive long rest.",
    "Integrated Protection|Armor integrates into your body and grants +1 AC.", "Specialized Design|Gain a skill and tool proficiency."
  ], [], { settingOnly: true }),
  yuanpureblood: ancestry("Yuan-ti Pureblood", "VGM", [
    "Darkvision|Darkvision 60 ft.", "Innate Spellcasting|Know Poison Spray and gain Animal Friendship (snakes) and Suggestion.",
    "Magic Resistance|Advantage on saves against spells and magical effects.", "Poison Immunity|Immune to poison damage and condition."
  ], ["Yuan-ti Pureblood", "Legacy Yuan-ti"]),
  yuanti: ancestry("Yuan-ti", "MPMM", [
    "Darkvision|Darkvision 60 ft.", "Magic Resistance|Advantage on saves against spells.", "Poison Resilience|Resist poison damage and gain poison-save advantage.",
    "Serpentine Spellcasting|Know Poison Spray and gain Animal Friendship and Suggestion at increasing levels."
  ], ["MotM Yuan-ti", "MPMM Yuan-ti"]),

  aetherborn: ancestry("Aetherborn", "PSK", [
    "Darkvision|Darkvision 60 ft.", "Born of Aether|Gain necrotic resistance and unusual biological immunities.",
    "Menacing|Gain Intimidation proficiency.", "Languages|Know Common and two additional languages."
  ], [], { settingOnly: true }),
  aven: ancestry("Aven", "PSA", [
    "Flight|Gain a flying speed while not wearing medium or heavy armor."
  ], [], { settingOnly: true }),
  khenra: ancestry("Khenra", "PSA", [
    "Khenra Weapon Training|Gain legacy martial proficiencies.", "Twin Bond|Gain benefits based on whether your twin lives and is nearby."
  ], [], { settingOnly: true }),
  kor: ancestry("Kor", "PSZ", [
    "Lucky|Reroll a natural 1 on an attack, check, or save.", "Brave|Advantage against fright.",
    "Climbing|Gain Athletics proficiency and climb benefits.", "Kor Weapon Training|Gain legacy weapon proficiencies."
  ], [], { settingOnly: true }),
  merfolk: ancestry("Merfolk", "PSZ / PSX", [
    "Amphibious|Breathe air and water.", "Swim|Gain a swimming speed.", { name: "Merfolk Creed", choice: "merfolk_creed" }
  ], [], { settingOnly: true }),
  naga: ancestry("Naga", "PSA", [
    "Speed Burst|Lower your body to increase walking speed.", "Natural Weapons|Use fangs and constricting body attacks.",
    "Poison Immunity|Immune to poison damage and condition.", "Poison Affinity|Gain Poison Spray and Animal Friendship (snakes)."
  ], [], { settingOnly: true }),
  siren: ancestry("Siren", "PSI", [
    "Flight|Gain a flying speed while not wearing medium or heavy armor.", "Siren's Song|Know the Friends cantrip and gain Performance proficiency."
  ], [], { settingOnly: true }),
  vampire: ancestry("Vampire", "PSZ / PSX", [
    "Darkvision|Darkvision 60 ft.", "Vampiric Resistance|Resist necrotic damage.",
    "Bloodthirst|Natural bite can drain life from a grappled, restrained, incapacitated, or willing creature.",
    "Feast of Blood|A successful drain grants temporary benefits."
  ], ["Ixalan Vampire", "Zendikar Vampire"], { settingOnly: true }),

  dhampir: ancestry("Dhampir", "VRGR", [
    "Ancestral Legacy|Retain selected proficiencies or movement from a former race when applicable.", "Darkvision|Darkvision 60 ft.",
    "Deathless Nature|No breathing required.", "Spider Climb|Gain climbing speed; at level 3 move on walls/ceilings hands-free.",
    "Vampiric Bite|A Constitution-based natural weapon can empower you or restore HP."
  ], [], { lineage: true }),
  hexblood: ancestry("Hexblood", "VRGR", [
    "Ancestral Legacy|Retain selected proficiencies or movement from a former race when applicable.", "Darkvision|Darkvision 60 ft.",
    "Eerie Token|Create a token used for remote communication or viewing.", "Hex Magic|Cast Disguise Self and Hex once per long rest and with spell slots."
  ], [], { lineage: true }),
  reborn: ancestry("Reborn", "VRGR", [
    "Ancestral Legacy|Retain selected proficiencies or movement from a former race when applicable.", "Deathless Nature|Gain numerous benefits from being neither fully living nor dead.",
    "Knowledge from a Past Life|Add a d6 to a skill check PB times per long rest."
  ], [], { lineage: true })
};

const STANDARD_SUBRACES = {
  blackdragonbornphb: ancestry("Black Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Black dragon ancestry: acid damage.",
    feature("Breath Weapon", 1, "Action: exhale acid in a 5-by-30-foot line. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 acid." }, { level: 6, text: "3d6 acid." }, { level: 11, text: "4d6 acid." }, { level: 16, text: "5d6 acid." }
    ]}),
    "Damage Resistance|Resist acid damage."
  ], ["Black Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  bluedragonbornphb: ancestry("Blue Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Blue dragon ancestry: lightning damage.",
    feature("Breath Weapon", 1, "Action: exhale lightning in a 5-by-30-foot line. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 lightning." }, { level: 6, text: "3d6 lightning." }, { level: 11, text: "4d6 lightning." }, { level: 16, text: "5d6 lightning." }
    ]}),
    "Damage Resistance|Resist lightning damage."
  ], ["Blue Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  brassdragonbornphb: ancestry("Brass Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Brass dragon ancestry: fire damage.",
    feature("Breath Weapon", 1, "Action: exhale fire in a 5-by-30-foot line. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 fire." }, { level: 6, text: "3d6 fire." }, { level: 11, text: "4d6 fire." }, { level: 16, text: "5d6 fire." }
    ]}),
    "Damage Resistance|Resist fire damage."
  ], ["Brass Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  bronzedragonbornphb: ancestry("Bronze Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Bronze dragon ancestry: lightning damage.",
    feature("Breath Weapon", 1, "Action: exhale lightning in a 5-by-30-foot line. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 lightning." }, { level: 6, text: "3d6 lightning." }, { level: 11, text: "4d6 lightning." }, { level: 16, text: "5d6 lightning." }
    ]}),
    "Damage Resistance|Resist lightning damage."
  ], ["Bronze Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  copperdragonbornphb: ancestry("Copper Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Copper dragon ancestry: acid damage.",
    feature("Breath Weapon", 1, "Action: exhale acid in a 5-by-30-foot line. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 acid." }, { level: 6, text: "3d6 acid." }, { level: 11, text: "4d6 acid." }, { level: 16, text: "5d6 acid." }
    ]}),
    "Damage Resistance|Resist acid damage."
  ], ["Copper Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  golddragonbornphb: ancestry("Gold Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Gold dragon ancestry: fire damage.",
    feature("Breath Weapon", 1, "Action: exhale fire in a 15-foot cone. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 fire." }, { level: 6, text: "3d6 fire." }, { level: 11, text: "4d6 fire." }, { level: 16, text: "5d6 fire." }
    ]}),
    "Damage Resistance|Resist fire damage."
  ], ["Gold Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  greendragonbornphb: ancestry("Green Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Green dragon ancestry: poison damage.",
    feature("Breath Weapon", 1, "Action: exhale poison in a 15-foot cone. Creatures make a Constitution save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 poison." }, { level: 6, text: "3d6 poison." }, { level: 11, text: "4d6 poison." }, { level: 16, text: "5d6 poison." }
    ]}),
    "Damage Resistance|Resist poison damage."
  ], ["Green Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  reddragonbornphb: ancestry("Red Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Red dragon ancestry: fire damage.",
    feature("Breath Weapon", 1, "Action: exhale fire in a 15-foot cone. Creatures make a Dexterity save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 fire." }, { level: 6, text: "3d6 fire." }, { level: 11, text: "4d6 fire." }, { level: 16, text: "5d6 fire." }
    ]}),
    "Damage Resistance|Resist fire damage."
  ], ["Red Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  silverdragonbornphb: ancestry("Silver Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|Silver dragon ancestry: cold damage.",
    feature("Breath Weapon", 1, "Action: exhale cold in a 15-foot cone. Creatures make a Constitution save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 cold." }, { level: 6, text: "3d6 cold." }, { level: 11, text: "4d6 cold." }, { level: 16, text: "5d6 cold." }
    ]}),
    "Damage Resistance|Resist cold damage."
  ], ["Silver Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  whitedragonbornphb: ancestry("White Dragonborn (PHB)", "PHB", [
    "Draconic Ancestry|White dragon ancestry: cold damage.",
    feature("Breath Weapon", 1, "Action: exhale cold in a 15-foot cone. Creatures make a Constitution save (DC 8 + CON modifier + PB); failure takes full damage and success takes half.", { scaling: [
      { level: 1, text: "Damage: 2d6 cold." }, { level: 6, text: "3d6 cold." }, { level: 11, text: "4d6 cold." }, { level: 16, text: "5d6 cold." }
    ]}),
    "Damage Resistance|Resist cold damage."
  ], ["White Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),

  hilldwarf: ancestry("Hill Dwarf", "PHB", [
    "Dwarven Toughness|Maximum HP increases by 1 per character level."
  ], ["Gold Dwarf"], { parent: "dwarf" }),
  mountaindwarf: ancestry("Mountain Dwarf", "PHB", [
    "Dwarven Armor Training|Gain light and medium armor proficiency."
  ], ["Shield Dwarf"], { parent: "dwarf" }),
  duergar: ancestry("Duergar", "SCAG / MToF / MPMM reprint", [
    "Superior Darkvision|Legacy darkvision 120 ft.", "Duergar Resilience|Legacy advantage against illusions/charm/paralysis plus poison resilience.",
    "Duergar Magic|Gain Enlarge/Reduce at level 3 and Invisibility at level 5; use depends on printing.",
    "Sunlight Sensitivity|Appears only in legacy printings.", "Psionic Fortitude|MPMM version has charm/stun advantage."
  ], ["Gray Dwarf"], { parent: "dwarf" }),
  markofwarding: ancestry("Mark of Warding Dwarf", "ERLW", [
    "Warder’s Intuition|Add a d4 to Investigation and thieves' tools checks.", "Wards and Seals|Cast Alarm and Arcane Lock with mark benefits.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Dwarf Mark of Warding"], { parent: "dwarf", settingOnly: true }),

  highelf: ancestry("High Elf", "PHB", [
    "Elf Weapon Training|Gain legacy elven weapon proficiencies.", { name: "Cantrip", choice: "high_elf_cantrip" }, "Extra Language|Know one additional language."
  ], ["High Elf (Sun)", "High Elf (Moon)", "Sun Elf", "Moon Elf"], { parent: "elf" }),
  woodelf: ancestry("Wood Elf", "PHB", [
    "Elf Weapon Training|Gain legacy elven weapon proficiencies.", "Fleet of Foot|Walking speed is 35 ft.",
    "Mask of the Wild|Hide while lightly obscured by natural phenomena."
  ], ["Woodland Elf"], { parent: "elf" }),
  drow: ancestry("Drow", "PHB", [
    "Superior Darkvision|Darkvision 120 ft.", "Sunlight Sensitivity|Legacy disadvantage in direct sunlight.",
    "Drow Magic|Learn Dancing Lights; gain Faerie Fire at level 3 and Darkness at level 5.",
    "Drow Weapon Training|Gain rapier, shortsword, and hand crossbow proficiency."
  ], ["Dark Elf"], { parent: "elf" }),
  eladrin: ancestry("Eladrin", "MToF / MPMM reprint", [
    { name: "Fey Step", choice: ["eladrin_season", "fey_step_season"] }
  ], ["Eladrin Elf"], { parent: "elf" }),
  seaelf: ancestry("Sea Elf", "MToF / MPMM reprint", [
    "Sea Elf Training|Legacy weapon proficiencies.", "Child of the Sea|Gain swimming speed and amphibious breathing.",
    "Friend of the Sea|Communicate simple ideas with swimming beasts.", "Cold Resistance|MPMM version resists cold damage."
  ], ["Aquatic Elf"], { parent: "elf" }),
  shadarkai: ancestry("Shadar-kai", "MToF / MPMM reprint", [
    "Necrotic Resistance|Resist necrotic damage.", "Blessing of the Raven Queen|Teleport as a bonus action; from level 3 gain brief resistance afterward."
  ], ["Shadar Kai"], { parent: "elf" }),
  pallidelf: ancestry("Pallid Elf", "EGtW", [
    "Incisive Sense|Advantage on Investigation and Insight.", "Blessing of the Moon Weaver|Learn Light; gain Sleep at level 3 and Invisibility at level 5."
  ], ["Pallid"], { parent: "elf", settingOnly: true }),
  markofshadow: ancestry("Mark of Shadow Elf", "ERLW", [
    "Cunning Intuition|Add a d4 to Performance and Stealth checks.", "Shape Shadows|Know Minor Illusion and later cast Invisibility.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Elf Mark of Shadow"], { parent: "elf", settingOnly: true }),
  lightfoot: ancestry("Lightfoot Halfling", "PHB", [
    "Naturally Stealthy|Hide when obscured only by a creature at least one size larger."
  ], ["Lightfoot"], { parent: "halfling" }),
  stout: ancestry("Stout Halfling", "PHB", [
    "Stout Resilience|Advantage against poison and resistance to poison damage."
  ], ["Stout", "Strongheart Halfling"], { parent: "halfling" }),
  ghostwise: ancestry("Ghostwise Halfling", "SCAG", [
    "Silent Speech|Communicate telepathically with a nearby creature that shares a language."
  ], ["Ghostwise"], { parent: "halfling", settingOnly: true }),
  lotusden: ancestry("Lotusden Halfling", "EGtW", [
    "Child of the Wood|Know Druidcraft; gain Entangle at level 3 and Spike Growth at level 5.",
    "Timberwalk|Move through nonmagical plants and difficult terrain more easily."
  ], ["Lotusden"], { parent: "halfling", settingOnly: true }),
  markofhealing: ancestry("Mark of Healing Halfling", "ERLW", [
    "Medical Intuition|Add a d4 to Medicine and herbalism kit checks.", "Healing Touch|Cast Cure Wounds and Lesser Restoration with mark limits.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Halfling Mark of Healing"], { parent: "halfling", settingOnly: true }),
  markofhospitality: ancestry("Mark of Hospitality Halfling", "ERLW", [
    "Ever Hospitable|Add a d4 to Persuasion and brewer's supplies/cook's utensils checks.", "Innkeeper's Magic|Gain Prestidigitation, Purify Food and Drink, and Unseen Servant.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Halfling Mark of Hospitality"], { parent: "halfling", settingOnly: true }),

  forestgnome: ancestry("Forest Gnome", "PHB", [
    "Natural Illusionist|Know Minor Illusion using Intelligence.", "Speak with Small Beasts|Communicate simple ideas with Small or smaller beasts."
  ], ["Forest"], { parent: "gnome" }),
  rockgnome: ancestry("Rock Gnome", "PHB", [
    "Artificer's Lore|Double PB on qualifying History checks about magic, alchemy, or technology.", "Tinker|Construct small clockwork devices with tinker's tools."
  ], ["Rock"], { parent: "gnome" }),
  deepgnome: ancestry("Deep Gnome", "SCAG / MToF / MPMM reprint", [
    "Superior Darkvision|Darkvision 120 ft.", "Stone Camouflage / Gift of the Svirfneblin|Stealth or magical benefits depending on printing.",
    "Gnomish Magic Resistance|Later version has advantage on mental saves against spells."
  ], ["Svirfneblin"], { parent: "gnome" }),
  markofscribing: ancestry("Mark of Scribing Gnome", "ERLW", [
    "Gifted Scribe|Add a d4 to History and calligrapher's supplies checks.", "Scribe's Insight|Know Message and cast Comprehend Languages and Magic Mouth with mark limits.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Gnome Mark of Scribing"], { parent: "gnome", settingOnly: true }),

  varianthuman: ancestry("Variant Human", "PHB", [
    { name: "Skill", choice: "variant_human_skill" }, { name: "Feat", choice: "feat" }
  ], ["Human Variant", "VHuman"], { parent: "human" }),
  markofhandling: ancestry("Mark of Handling Human", "ERLW", [
    "Wild Intuition|Add a d4 to Animal Handling and Nature checks.", "Primal Connection|Cast Animal Friendship and Speak with Animals with mark limits.",
    "The Bigger They Are|Animal magic can affect monstrosities with low Intelligence.", "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Human Mark of Handling"], { parent: "human", settingOnly: true }),
  markofmaking: ancestry("Mark of Making Human", "ERLW", [
    "Artisan's Intuition|Add a d4 to Arcana and artisan's tools checks.", "Maker's Gift|Gain one artisan's tool proficiency.",
    "Spellsmith|Know Mending and cast Magic Weapon with mark limits.", "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Human Mark of Making"], { parent: "human", settingOnly: true }),
  markofpassage: ancestry("Mark of Passage Human", "ERLW", [
    "Courier's Speed|Walking speed is 35 ft.", "Intuitive Motion|Add a d4 to Acrobatics and land-vehicle checks.",
    "Magical Passage|Cast Misty Step once per long rest.", "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Human Mark of Passage"], { parent: "human", settingOnly: true }),
  markofsentinel: ancestry("Mark of Sentinel Human", "ERLW", [
    "Sentinel's Intuition|Add a d4 to Insight and Perception checks.", "Guardian's Shield|Cast Shield once per long rest.",
    "Vigilant Guardian|Swap places and take a nearby ally's attack as a reaction.", "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Human Mark of Sentinel"], { parent: "human", settingOnly: true }),
  markoffindinghuman: ancestry("Mark of Finding Human", "ERLW", [
    "Hunter's Intuition|Add a d4 to Perception and Survival checks.", "Finder's Magic|Cast Hunter's Mark and Locate Object with mark limits.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Human Mark of Finding"], { parent: "human", settingOnly: true }),
  keldon: ancestry("Keldon Human", "PSD", [
    "Keldon Resilience|Legacy setting-specific endurance and Strength benefits."
  ], ["Keldon"], { parent: "human", settingOnly: true }),

  markofdetection: ancestry("Mark of Detection Half-Elf", "ERLW", [
    "Deductive Intuition|Add a d4 to Investigation and Insight checks.", "Magical Detection|Cast Detect Magic and Detect Poison and Disease with mark limits.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Half-Elf Mark of Detection"], { parent: "halfelf", settingOnly: true, replaceParent: ["Skill Versatility"] }),
  markofstorm: ancestry("Mark of Storm Half-Elf", "ERLW", [
    "Windwright's Intuition|Add a d4 to Acrobatics and navigator's tools checks.", "Storm's Boon|Resist lightning damage.",
    "Headwinds|Know Gust and cast Gust of Wind with mark limits.", "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Half-Elf Mark of Storm"], { parent: "halfelf", settingOnly: true, replaceParent: ["Skill Versatility"] }),
  halfelfaquatic: ancestry("Aquatic Half-Elf", "SCAG", ["Swim Speed|Gain a swimming speed of 30 ft."], ["Half-Elf Aquatic"], { parent: "halfelf", settingOnly: true, replaceParent: ["Skill Versatility"] }),
  halfelfdrow: ancestry("Drow Half-Elf", "SCAG", ["Drow Magic|Gain the drow's innate spellcasting."], ["Half-Drow"], { parent: "halfelf", settingOnly: true, replaceParent: ["Skill Versatility"] }),
  halfelfmoon: ancestry("Moon/Sun Half-Elf", "SCAG", ["Elf Weapon Training or Cantrip|Choose the relevant high-elf inherited trait."], ["Sun Half-Elf", "Moon Half-Elf"], { parent: "halfelf", settingOnly: true, replaceParent: ["Skill Versatility"] }),
  halfelfwood: ancestry("Wood Half-Elf", "SCAG", ["Wood Elf Heritage|Choose Elf Weapon Training, Fleet of Foot, or Mask of the Wild."], ["Half-Wood Elf"], { parent: "halfelf", settingOnly: true, replaceParent: ["Skill Versatility"] }),
  markoffindinghalforc: ancestry("Mark of Finding Half-Orc", "ERLW", [
    "Hunter's Intuition|Add a d4 to Perception and Survival checks.", "Finder's Magic|Cast Hunter's Mark and Locate Object with mark limits.",
    "Spells of the Mark|Add mark spells to a spellcasting class list."
  ], ["Half-Orc Mark of Finding"], { parent: "halforc", settingOnly: true, replaceParent: ["Menacing", "Savage Attacks"] }),

  feraltiefling: ancestry("Feral Tiefling", "SCAG", ["Feral Ability Scores|Use the legacy Feral ability-score variant."], ["Feral"], { parent: "tiefling", settingOnly: true }),
  devilstongue: ancestry("Devil's Tongue Tiefling", "SCAG", ["Devil's Tongue|Gain Vicious Mockery, Charm Person, and Enthrall at increasing levels."], ["Devil's Tongue"], { parent: "tiefling", settingOnly: true, replaceParent: ["Infernal Legacy"] }),
  hellfire: ancestry("Hellfire Tiefling", "SCAG", ["Hellfire Legacy|Gain Thaumaturgy, Burning Hands, and Darkness at increasing levels."], ["Hellfire"], { parent: "tiefling", settingOnly: true, replaceParent: ["Infernal Legacy"] }),
  wingedtiefling: ancestry("Winged Tiefling", "SCAG", ["Winged|Gain a flying speed while not wearing heavy armor."], ["Winged"], { parent: "tiefling", settingOnly: true, replaceParent: ["Infernal Legacy"] }),
  baalzebul: ancestry("Baalzebul Tiefling", "MToF", ["Legacy of Maladomini|Gain Thaumaturgy, Ray of Sickness, and Crown of Madness at increasing levels."], ["Baalzebul"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  dispater: ancestry("Dispater Tiefling", "MToF", ["Legacy of Dis|Gain Thaumaturgy, Disguise Self, and Detect Thoughts at increasing levels."], ["Dispater"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  fierna: ancestry("Fierna Tiefling", "MToF", ["Legacy of Phlegethos|Gain Friends, Charm Person, and Suggestion at increasing levels."], ["Fierna"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  glasya: ancestry("Glasya Tiefling", "MToF", ["Legacy of Malbolge|Gain Minor Illusion, Disguise Self, and Invisibility at increasing levels."], ["Glasya"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  levistus: ancestry("Levistus Tiefling", "MToF", ["Legacy of Stygia|Gain Ray of Frost, Armor of Agathys, and Darkness at increasing levels."], ["Levistus"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  mammon: ancestry("Mammon Tiefling", "MToF", ["Legacy of Minauros|Gain Mage Hand, Tenser's Floating Disk, and Arcane Lock at increasing levels."], ["Mammon"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  mephistopheles: ancestry("Mephistopheles Tiefling", "MToF", ["Legacy of Cania|Gain Mage Hand, Burning Hands, and Flame Blade at increasing levels."], ["Mephistopheles"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),
  zariel: ancestry("Zariel Tiefling", "MToF", ["Legacy of Avernus|Gain Thaumaturgy, Searing Smite, and Branding Smite at increasing levels."], ["Zariel"], { parent: "tiefling", replaceParent: ["Infernal Legacy"] }),

  airgenasi: ancestry("Air Genasi", "EEPC / MPMM reprint", [
    "Unending Breath|Hold breath indefinitely while conscious.", "Lightning Resistance|Later printing resists lightning.",
    "Mingle with the Wind|Gain levitation and later additional air magic depending on printing."
  ], ["Air"], { parent: "genasi" }),
  earthgenasi: ancestry("Earth Genasi", "EEPC / MPMM reprint", [
    "Earth Walk|Ignore certain earth/stone difficult terrain.", "Merge with Stone|Cast Pass without Trace; later printing also grants Blade Ward."
  ], ["Earth"], { parent: "genasi" }),
  firegenasi: ancestry("Fire Genasi", "EEPC / MPMM reprint", [
    "Darkvision|Darkvision with legacy fire-themed coloration.", "Fire Resistance|Resist fire damage.",
    "Reach to the Blaze|Gain Produce Flame and Burning Hands; later version adds Flame Blade."
  ], ["Fire"], { parent: "genasi" }),
  watergenasi: ancestry("Water Genasi", "EEPC / MPMM reprint", [
    "Acid Resistance|Resist acid damage.", "Amphibious|Breathe air and water.", "Swim|Gain a swimming speed.",
    "Call to the Wave|Gain Shape Water and Create or Destroy Water; later version adds Water Walk."
  ], ["Water"], { parent: "genasi" }),

  protector: ancestry("Protector Aasimar", "VGM", [
    "Radiant Soul|From level 3, transform for flight and extra radiant damage once per long rest."
  ], ["Protector"], { parent: "aasimar" }),
  scourge: ancestry("Scourge Aasimar", "VGM", [
    "Radiant Consumption|From level 3, transform into a damaging radiant aura once per long rest."
  ], ["Scourge"], { parent: "aasimar" }),
  fallen: ancestry("Fallen Aasimar", "VGM", [
    "Necrotic Shroud|From level 3, transform to frighten nearby creatures and add necrotic damage once per long rest."
  ], ["Fallen"], { parent: "aasimar" }),
  motmaasimar: ancestry("Aasimar (MPMM)", "MPMM", [
    { name: "Celestial Revelation", choice: ["celestial_revelation", "aasimar_revelation"] }
  ], ["MotM Aasimar", "MPMM Aasimar"], { parent: "aasimar" }),

  githyanki: ancestry("Githyanki", "MToF / MPMM reprint", [
    "Decadent Mastery / Astral Knowledge|Gain or temporarily choose proficiencies depending on printing.",
    "Githyanki Psionics|Gain Mage Hand, Jump, and Misty Step at increasing levels.", "Psychic Resilience|MPMM version resists psychic damage."
  ], ["Gith-yanki"], { parent: "gith" }),
  githzerai: ancestry("Githzerai", "MToF / MPMM reprint", [
    "Mental Discipline|Gain charm/fright defenses.", "Githzerai Psionics|Gain Mage Hand, Shield, and Detect Thoughts at increasing levels.",
    "Psychic Resilience|MPMM version resists psychic damage."
  ], ["Gith-zerai"], { parent: "gith" }),

  beasthide: ancestry("Beasthide Shifter", "ERLW", ["Shifting Feature|Gain extra temporary HP and +1 AC while shifted."], ["Beasthide"], { parent: "shifter", settingOnly: true }),
  longtooth: ancestry("Longtooth Shifter", "ERLW", ["Shifting Feature|Make a bonus-action fang attack while shifted."], ["Longtooth"], { parent: "shifter", settingOnly: true }),
  swiftstride: ancestry("Swiftstride Shifter", "ERLW", ["Shifting Feature|Gain speed and reaction movement while shifted."], ["Swiftstride"], { parent: "shifter", settingOnly: true }),
  wildhunt: ancestry("Wildhunt Shifter", "ERLW", ["Shifting Feature|Gain Wisdom-check advantage and suppress nearby advantage against you while shifted."], ["Wildhunt"], { parent: "shifter", settingOnly: true }),

  chromaticdragonborn: ancestry("Chromatic Dragonborn", "FTD", [
    { name: "Chromatic Ancestry", choice: "chromatic_ancestry" }, "Breath Weapon|Replace one Attack action attack with a PB-use elemental breath; damage scales.",
    "Draconic Resistance|Resist the ancestry damage type.", "Chromatic Warding|At level 5, become temporarily immune to that type once per long rest."
  ], ["Fizban Chromatic Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  metallicdragonborn: ancestry("Metallic Dragonborn", "FTD", [
    { name: "Metallic Ancestry", choice: "metallic_ancestry" }, "Breath Weapon|Replace one Attack action attack with a PB-use elemental breath; damage scales.",
    "Draconic Resistance|Resist the ancestry damage type.", "Metallic Breath Weapon|At level 5, gain enervating and repulsion breaths once per long rest."
  ], ["Fizban Metallic Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  gemdragonborn: ancestry("Gem Dragonborn", "FTD", [
    { name: "Gem Ancestry", choice: "gem_ancestry" }, "Breath Weapon|Replace one Attack action attack with a PB-use elemental breath; damage scales.",
    "Draconic Resistance|Resist the ancestry damage type.", "Psionic Mind|Communicate telepathically nearby.",
    "Gem Flight|At level 5, manifest temporary spectral wings once per long rest."
  ], ["Fizban Gem Dragonborn"], { parent: "dragonborn", replaceAllParentFeatures: true }),
  draconblood: ancestry("Draconblood Dragonborn", "EGtW", [
    "Forceful Presence|Reroll a failed Intimidation or Persuasion check once per rest.", "Darkvision|Darkvision 60 ft."
  ], ["Draconblood"], { parent: "dragonborn", settingOnly: true, replaceParent: ["Damage Resistance"] }),
  ravenite: ancestry("Ravenite Dragonborn", "EGtW", [
    "Darkvision|Darkvision 60 ft.", "Vengeful Assault|Reaction: attack a nearby creature that damages you once per rest."
  ], ["Ravenite"], { parent: "dragonborn", settingOnly: true, replaceParent: ["Damage Resistance"] }),

  hawkheadedaven: ancestry("Hawk-Headed Aven", "PSA", ["Hawkeyed|Gain Perception proficiency and ignore long-range disadvantage with ranged weapons."], ["Hawk Aven"], { parent: "aven", settingOnly: true }),
  ibisheadedaven: ancestry("Ibis-Headed Aven", "PSA", ["Kefnet's Blessing|Add half PB to Intelligence checks in which you are not proficient."], ["Ibis Aven"], { parent: "aven", settingOnly: true })
};

/* =========================================================
   LOOKUPS AND SELECTION RESOLUTION
   ========================================================= */

const CLASS_ALIASES = {
  artificer: ["artificer"], barbarian: ["barbarian", "barb"], bard: ["bard"],
  cleric: ["cleric"], druid: ["druid"], fighter: ["fighter"], monk: ["monk"],
  paladin: ["paladin", "pally"], ranger: ["ranger"], rogue: ["rogue"],
  sorcerer: ["sorcerer", "sorc"], warlock: ["warlock", "lock"], wizard: ["wizard", "mage"]
};

const ALL_CLASSES = { ...STANDARD_CLASSES, ...CUSTOM_CLASSES };
const ALL_SUBCLASSES = { ...STANDARD_SUBCLASSES, ...CUSTOM_SUBCLASSES };
const ALL_RACES = { ...STANDARD_RACES, ...CUSTOM_RACES };
const ALL_SUBRACES = { ...STANDARD_SUBRACES, ...CUSTOM_SUBRACES };

function makeIndex(records, extraAliases = {}) {
  const index = new Map();
  for (const [key, value] of Object.entries(records)) {
    const aliases = unique([key, value.name, ...arr(value.aliases), ...arr(extraAliases[key])]);
    const indexed = { key, value };
    for (const alias of aliases) {
      const aliasKey = norm(alias);
      if (!aliasKey) continue;
      if (!index.has(aliasKey)) index.set(aliasKey, []);
      if (!index.get(aliasKey).some(existing => existing.key === key)) index.get(aliasKey).push(indexed);
    }
  }
  return index;
}

const classIndex = makeIndex(ALL_CLASSES, CLASS_ALIASES);
const subclassIndex = makeIndex(ALL_SUBCLASSES);
const raceIndex = makeIndex(ALL_RACES);
const subraceIndex = makeIndex(ALL_SUBRACES);

function candidateNames(raw) {
  const text = String(raw?.name ?? raw ?? "").trim();
  if (!text) return [];
  const candidates = [text];
  if (text.includes(":")) candidates.push(text.slice(text.indexOf(":") + 1).trim());
  candidates.push(text.replace(/^\w[\w -]*?\s*:\s*/, "").trim());
  candidates.push(text.replace(/\s*\([^)]*\)\s*$/, "").trim());
  if (text.includes(":")) candidates.push(text.slice(text.indexOf(":") + 1).replace(/\s*\([^)]*\)\s*$/, "").trim());
  return unique(candidates.map(norm));
}

function resolveIndexed(index, raw, parentHint = "") {
  for (const candidate of candidateNames(raw)) {
    const matches = index.get(candidate) ?? [];
    if (!matches.length) continue;
    if (parentHint) {
      const parentMatch = matches.find(item => norm(item.value.parent) === norm(parentHint));
      if (parentMatch) return parentMatch;
    }
    return matches[0];
  }
  return null;
}

const warnings = [];

const resolvedClasses = new Map();
for (const parsed of parsedClasses) {
  const match = resolveIndexed(classIndex, parsed.name);
  if (!match) {
    warnings.push(`Unknown class: ${parsed.name}`);
    continue;
  }
  const current = resolvedClasses.get(match.key);
  const level = parsed.level ?? 1;
  if (!current || level > current.level) resolvedClasses.set(match.key, { ...match, level });
}

function subclassInputs() {
  const result = [];
  const add = (value, hint = "") => {
    if (value == null || value === "") return;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const named = value.subclass ?? value.name;
      if (named) {
        result.push({ raw: named, hint: value.class ?? value.parent ?? hint });
      } else {
        for (const [key, item] of Object.entries(value)) add(item, key);
      }
      return;
    }
    const text = String(value).trim();
    const colon = text.indexOf(":");
    if (colon > 0) {
      const possibleClass = text.slice(0, colon).trim();
      const classMatch = resolveIndexed(classIndex, possibleClass);
      if (classMatch) {
        result.push({ raw: text.slice(colon + 1).trim(), hint: classMatch.key });
        return;
      }
    }
    result.push({ raw: text, hint });
  };

  for (const value of arr(p.subclasses)) add(value);
  for (const value of arr(p.subclass)) add(value);
  for (const [key, selected] of resolvedClasses) {
    const className = selected.value.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    add(p[`${key}_subclass`] ?? p[`${className}_subclass`], key);
  }
  return result;
}

const selectedSubclasses = new Map();
for (const item of subclassInputs()) {
  let parentHint = item.hint;
  if (!parentHint && resolvedClasses.size === 1) parentHint = [...resolvedClasses.keys()][0];
  const hintedClass = resolveIndexed(classIndex, parentHint);
  if (hintedClass) parentHint = hintedClass.key;
  const match = resolveIndexed(subclassIndex, item.raw, parentHint);
  if (!match) {
    warnings.push(`Unknown subclass: ${item.raw}`);
    continue;
  }
  if (parentHint && norm(match.value.parent) !== norm(parentHint)) {
    warnings.push(`${match.value.name} does not belong to ${ALL_CLASSES[parentHint]?.name ?? parentHint}.`);
    continue;
  }
  const inlineChoice = String(item.raw).match(/\(([^)]+)\)\s*$/)?.[1]?.trim();
  if (inlineChoice) {
    const choiceKeys = {
      land: "circle_land", totemwarrior: "totem_spirit", stormherald: "storm_aura",
      genie: "genie_kind", lunarsorcery: "lunar_phase", draconicbloodline: "dragon_ancestor"
    };
    const choiceKey = choiceKeys[match.key];
    if (choiceKey) inferredChoices.set(choiceKey, inlineChoice);
  }
  selectedSubclasses.set(match.value.parent, match);
}

const raceRaw = p.race ?? p.ancestry ?? p.lineage ?? "";
const subraceRaw = p.subrace ?? p.heritage ?? "";
let selectedRace = resolveIndexed(raceIndex, raceRaw);
let selectedSubrace = resolveIndexed(subraceIndex, subraceRaw);

if (!selectedSubrace && raceRaw) {
  const raceAsSubrace = resolveIndexed(subraceIndex, raceRaw);
  if (raceAsSubrace) selectedSubrace = raceAsSubrace;
}

if (selectedSubrace) {
  const parent = resolveIndexed(raceIndex, selectedSubrace.value.parent);
  if (!selectedRace || selectedRace.key !== parent?.key) {
    if (selectedRace && parent) warnings.push(`${selectedSubrace.value.name} replaces the inferred race ${selectedRace.value.name} with ${parent.value.name}.`);
    selectedRace = parent ?? selectedRace;
  }
}

const inlineAncestryChoice = String(subraceRaw || raceRaw).match(/\(([^)]+)\)\s*$/)?.[1]?.trim();
if (inlineAncestryChoice && !/^(mpmm|motm|legacy|vgm|mtof)$/i.test(inlineAncestryChoice)) {
  const ancestryChoiceKeys = {
    eladrin: "eladrin_season", chromaticdragonborn: "chromatic_ancestry",
    metallicdragonborn: "metallic_ancestry", gemdragonborn: "gem_ancestry"
  };
  const choiceKey = ancestryChoiceKeys[selectedSubrace?.key];
  if (choiceKey) inferredChoices.set(choiceKey, inlineAncestryChoice);
  if (selectedRace?.key === "dragonborn" && !selectedSubrace) inferredChoices.set("draconic_ancestry", inlineAncestryChoice);
}

if (raceRaw && !selectedRace && !selectedSubrace) warnings.push(`Unknown race or lineage: ${raceRaw}`);
if (subraceRaw && !selectedSubrace) warnings.push(`Unknown subrace: ${subraceRaw}`);

const ancestryPrinting = propertyValue(["ancestry_source", "race_source", "rules_printing"]);
const selectedAncestrySources = [selectedRace?.value.source, selectedSubrace?.value.source].filter(Boolean).join(" / ");
if (/reprint/i.test(selectedAncestrySources) && !ancestryPrinting) {
  warnings.push("This ancestry has materially different legacy and reprinted rules. Add `race_source` (for example, `VGM` or `MPMM`) to document which printing the character uses.");
}

/* =========================================================
   RESULT COLLECTION
   ========================================================= */

const showSources = p.show_feature_sources !== false;

function sectionTitle(name, source = "") {
  return showSources && source ? `${name} — ${source}` : name;
}

const sections = [];
const alwaysPreparedSpells = [];

function collectFeatureSection(title, items, level) {
  const available = availableFeatures(items, level);
  if (!available.length) return;
  sections.push({
    title,
    items: available.map(item => ({
      name: item.displayName,
      level: item.displayLevel,
      summary: item.displaySummary,
      source: item.source ?? "",
      choiceKeys: arr(item.choice).map(String),
      choiceLabel: item.choiceLabel ?? item.name
    }))
  });
}

if (selectedRace) {
  let parentFeatures = arr(selectedRace.value.features);
  if (selectedSubrace?.value.replaceAllParentFeatures) parentFeatures = [];
  if (selectedSubrace?.value.replaceParent?.length) {
    const replaced = selectedSubrace.value.replaceParent.map(norm);
    parentFeatures = parentFeatures.filter(item => !replaced.includes(norm(item.name)));
  }
  collectFeatureSection(sectionTitle(`${selectedRace.value.name} Features`, selectedRace.value.source), parentFeatures, totalLevel);
}

if (selectedSubrace) {
  collectFeatureSection(sectionTitle(`${selectedSubrace.value.name} Features`, selectedSubrace.value.source), selectedSubrace.value.features, totalLevel);
}

const subclassUnlock = {
  artificer: 3, barbarian: 3, bard: 3, cleric: 1, druid: 2, fighter: 3, monk: 3,
  paladin: 3, ranger: 3, rogue: 3, sorcerer: 1, warlock: 1, wizard: 2
};

for (const [key, selected] of resolvedClasses) {
  collectFeatureSection(
    sectionTitle(`${selected.value.name} ${selected.level} Features`, selected.value.source),
    selected.value.features,
    selected.level
  );

  const chosenSubclass = selectedSubclasses.get(key);
  if (chosenSubclass) {
    let subclassFeatures = chosenSubclass.value.features;
    if (key === "cleric") {
      const domainSummary = clericDomainSpellDescription(chosenSubclass.key);
      subclassFeatures = subclassFeatures.map(item => norm(item.name) === "domainspells" ? { ...item, summary: domainSummary } : item);
      alwaysPreparedSpells.push(...clericDomainSpellsAtLevel(chosenSubclass.key, selected.level));
    }
    collectFeatureSection(
      sectionTitle(`${chosenSubclass.value.name} Features`, chosenSubclass.value.source),
      subclassFeatures,
      selected.level
    );
  } else if (selected.level >= Number(subclassUnlock[key] ?? 1)) {
    warnings.push(`No ${selected.value.name} subclass entered.`);
  }
}

const manualFeatures = arr(p.custom_features ?? p.extra_features)
  .map(item => typeof item === "object"
    ? feature(item.name ?? "Custom Feature", Number(item.level ?? 1), item.summary ?? item.description ?? "", item)
    : feature(String(item), 1, "Entered directly in character frontmatter."))
  .filter(item => totalLevel >= Number(item.level ?? 1));

if (manualFeatures.length) collectFeatureSection("Additional Character Features", manualFeatures, totalLevel);

/* =========================================================
   LIVE CLASS / SUBCLASS RESOURCES

   These definitions describe maximums and recharge rules. The portal stores
   only the live amount remaining, so changing class, subclass, level, or an
   ability score updates the maximum without duplicating the feature catalog.
   ========================================================= */

const resources = [];
const abilityModifier = ability => Math.floor(((Number(p?.abilities?.[ability] ?? p?.[ability]) || 10) - 10) / 2);
const abilityUses = (ability, offset = 0) => Math.max(1, abilityModifier(ability) + offset);

function addResource(spec) {
  const maximum = spec.unlimited ? null : Math.max(0, Math.floor(Number(spec.max) || 0));
  if (!spec.id || (!spec.unlimited && maximum < 1)) return;
  const prepared = { unit: "uses", recharge: "long", shortRestRestore: 0, ...spec, max: maximum };
  const existing = resources.find(item => item.id === prepared.id);
  if (!existing) {
    resources.push(prepared);
    return;
  }
  if (prepared.unlimited || (!existing.unlimited && prepared.max > existing.max)) Object.assign(existing, prepared);
}

for (const [classKey, selectedClass] of resolvedClasses) {
  const level = selectedClass.level;
  const className = selectedClass.value.name;
  const subclass = selectedSubclasses.get(classKey);
  const subclassKey = subclass?.key ?? "";
  const subclassName = subclass?.value.name ?? "";
  const classSource = `${className}${subclassName ? ` · ${subclassName}` : ""}`;

  if (classKey === "artificer") {
    if (level >= 7) addResource({ id: "artificer.flash-of-genius", name: "Flash of Genius", max: abilityUses("intelligence"), source: className, description: "Spend one use to add your Intelligence modifier to a nearby ability check or saving throw. Recharges on a long rest." });
    if (subclassKey === "alchemist" && level >= 3) addResource({ id: "artificer.alchemist.experimental-elixir", name: "Free Experimental Elixirs", max: level >= 15 ? 3 : level >= 6 ? 2 : 1, source: classSource, description: "Tracks elixirs created without spending spell slots at the end of a long rest." });
    if (subclassKey === "artillerist" && level >= 3) addResource({ id: "artificer.artillerist.eldritch-cannon", name: "Free Eldritch Cannon", max: 1, source: classSource, description: "The first cannon after a long rest is free; later cannons require spell slots." });
    if (subclassKey === "armorer" && level >= 3) addResource({ id: "artificer.armorer.defensive-field", name: "Defensive Field", max: proficiencyBonus, source: classSource, description: "Guardian armor can grant temporary hit points this many times per long rest." });
    if (subclassKey === "battlesmith" && level >= 9) addResource({ id: "artificer.battle-smith.arcane-jolt", name: "Arcane Jolt", max: abilityUses("intelligence"), source: classSource, description: "Spend after your or the steel defender's hit to deal extra force damage or restore hit points." });
  }

  if (classKey === "barbarian") {
    const rageMaximum = level >= 20 ? null : level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2;
    addResource({ id: "barbarian.rage", name: "Rages", max: rageMaximum, unlimited: level >= 20, source: className, description: level >= 20 ? "Rage uses are unlimited." : "Spend one use when entering Rage. Recharges on a long rest." });
    if (subclassKey === "wildmagicbarbarian" && level >= 6) addResource({ id: "barbarian.wild-magic.bolstering-magic", name: "Bolstering Magic", max: proficiencyBonus, source: classSource, description: "Grant a d3 bonus or restore a spell slot. Recharges on a long rest." });
  }

  if (classKey === "bard") {
    const die = level >= 15 ? 12 : level >= 10 ? 10 : level >= 5 ? 8 : 6;
    addResource({ id: "bard.bardic-inspiration", name: "Bardic Inspiration", max: abilityUses("charisma"), die, unit: `d${die} dice`, recharge: level >= 5 ? "short" : "long", source: className, description: `Grant or spend your d${die} Bardic Inspiration dice. ${level >= 5 ? "Font of Inspiration restores them on a short or long rest." : "They recharge on a long rest."}` });
  }

  if (classKey === "cleric") {
    if (level >= 2) addResource({ id: "channel-divinity", name: "Channel Divinity", max: level >= 18 ? 3 : level >= 6 ? 2 : 1, recharge: "short", source: classSource, description: "Shared by Turn Undead, Harness Divine Power, and the selected domain's Channel Divinity options." });
    if (subclassKey === "war" && level >= 1) addResource({ id: "cleric.war.war-priest", name: "War Priest", max: abilityUses("wisdom"), source: classSource, description: "Make a weapon attack as a bonus action after taking the Attack action." });
    if (subclassKey === "light" && level >= 1) addResource({ id: "cleric.light.warding-flare", name: "Warding Flare", max: abilityUses("wisdom"), source: classSource, description: "Use a reaction to impose disadvantage on an attack; Improved Flare can protect an ally." });
    if (subclassKey === "tempest" && level >= 1) addResource({ id: "cleric.tempest.wrath-of-the-storm", name: "Wrath of the Storm", max: abilityUses("wisdom"), source: classSource, description: "Use a reaction after a nearby hit to deal lightning or thunder damage." });
    if (subclassKey === "peace" && level >= 1) addResource({ id: "cleric.peace.emboldening-bond", name: "Emboldening Bond", max: proficiencyBonus, source: classSource, description: "Create an Emboldening Bond this many times per long rest." });
  }

  if (classKey === "druid") {
    if (level >= 2) addResource({ id: "druid.wild-shape", name: "Wild Shape", max: level >= 20 ? null : 2, unlimited: level >= 20, recharge: "short", source: classSource, description: level >= 20 ? "Wild Shape uses are unlimited." : "Spent by Wild Shape and subclass features such as Starry Form, Symbiotic Entity, or a Wildfire Spirit." });
    if (subclassKey === "dreams" && level >= 2) addResource({ id: "druid.dreams.balm", name: "Balm of the Summer Court", max: level, die: 6, unit: "d6 dice", source: classSource, description: "Spend dice to heal a nearby creature and grant temporary hit points." });
    if (subclassKey === "shepherd" && level >= 2) addResource({ id: "druid.shepherd.spirit-totem", name: "Spirit Totem", max: 1, recharge: "short", source: classSource, description: "Summon the Bear, Hawk, or Unicorn spirit; recharges on a short or long rest." });
    if (subclassKey === "stars" && level >= 6) addResource({ id: "druid.stars.cosmic-omen", name: "Cosmic Omen", max: proficiencyBonus, source: classSource, description: "Use the day's Weal or Woe reaction this many times per long rest." });
  }

  if (classKey === "fighter") {
    addResource({ id: "fighter.second-wind", name: "Second Wind", max: 1, recharge: "short", source: className, description: `Bonus action: regain 1d10 + ${level} hit points.` });
    if (level >= 2) addResource({ id: "fighter.action-surge", name: "Action Surge", max: level >= 17 ? 2 : 1, recharge: "short", source: className, description: "Take one additional action; at level 17 the two uses still cannot be spent on the same turn." });
    if (level >= 9) addResource({ id: "fighter.indomitable", name: "Indomitable", max: level >= 17 ? 3 : level >= 13 ? 2 : 1, source: className, description: "Reroll a failed saving throw and use the new roll." });
    if (subclassKey === "battlemaster" && level >= 3) {
      const die = level >= 18 ? 12 : level >= 10 ? 10 : 8;
      addResource({ id: "fighter.battle-master.superiority-dice", name: "Superiority Dice", max: level >= 15 ? 6 : level >= 7 ? 5 : 4, die, unit: `d${die} dice`, recharge: "short", source: classSource, description: `Spend d${die} superiority dice to fuel Battle Master maneuvers.` });
    }
    if (subclassKey === "arcanearcher" && level >= 3) addResource({ id: "fighter.arcane-archer.arcane-shot", name: "Arcane Shot", max: 2, recharge: "short", source: classSource, description: "Spend after firing a qualifying magic arrow to apply a chosen Arcane Shot option." });
    if (subclassKey === "samurai" && level >= 3) addResource({ id: "fighter.samurai.fighting-spirit", name: "Fighting Spirit", max: 3, source: classSource, description: "Bonus action: gain advantage on weapon attacks and temporary hit points for the turn." });
    if (subclassKey === "cavalier" && level >= 7) addResource({ id: "fighter.cavalier.warding-maneuver", name: "Warding Maneuver", max: abilityUses("constitution"), source: classSource, description: "Reaction: add 1d8 to AC for yourself or a nearby creature and reduce damage on a hit." });
    if (subclassKey === "echoknight" && level >= 3) addResource({ id: "fighter.echo-knight.unleash-incarnation", name: "Unleash Incarnation", max: abilityUses("constitution"), source: classSource, description: "Make an additional melee attack from the echo's position during your Attack action." });
    if (subclassKey === "psiwarrior" && level >= 3) addResource({ id: "fighter.psi-warrior.psionic-energy", name: "Psionic Energy Dice", max: proficiencyBonus * 2, die: level >= 17 ? 12 : level >= 11 ? 10 : level >= 5 ? 8 : 6, unit: "dice", shortRestRestore: 1, source: classSource, description: "Fuel Psionic Power options. A bonus action can restore one die once per short or long rest." });
    if (subclassKey === "runeknight" && level >= 3) addResource({ id: "fighter.rune-knight.giants-might", name: "Giant's Might", max: proficiencyBonus, source: classSource, description: "Become Large, gain Strength benefits, and deal extra damage. Recharges on a long rest." });
  }

  if (classKey === "monk" && level >= 2) {
    addResource({ id: "monk.ki", name: "Ki Points", max: level, unit: "points", recharge: "short", source: classSource, description: "Spend on core Ki features and eligible Monastic Tradition features; meditate during a short or long rest to restore all points." });
    if (subclassKey === "ascendantdragon" && level >= 3) addResource({ id: "monk.ascendant-dragon.breath", name: "Free Breath of the Dragon", max: proficiencyBonus, source: classSource, description: "Free breath uses per long rest; further uses cost ki." });
    if (subclassKey === "ascendantdragon" && level >= 6) addResource({ id: "monk.ascendant-dragon.wings", name: "Wings Unfurled", max: proficiencyBonus, source: classSource, description: "Manifest spectral wings during Step of the Wind this many times per long rest." });
  }

  if (classKey === "paladin") {
    addResource({ id: "paladin.divine-sense", name: "Divine Sense", max: abilityUses("charisma", 1), source: className, description: "Detect nearby celestials, fiends, undead, and consecrated or desecrated places." });
    addResource({ id: "paladin.lay-on-hands", name: "Lay on Hands", max: level * 5, unit: "HP", source: className, description: "Spend points to restore hit points or expend five points to cure one poison or disease." });
    if (level >= 3) addResource({ id: "channel-divinity", name: "Channel Divinity", max: 1, recharge: "short", source: classSource, description: "Shared by the selected oath's Channel Divinity options and Harness Divine Power." });
    if (level >= 14) addResource({ id: "paladin.cleansing-touch", name: "Cleansing Touch", max: abilityUses("charisma"), source: className, description: "Use an action to end one spell on yourself or a willing creature." });
  }

  if (classKey === "ranger") {
    if (subclassKey === "horizonwalker" && level >= 7) addResource({ id: "ranger.horizon-walker.ethereal-step", name: "Ethereal Step", max: 1, recharge: "short", source: classSource, description: "Cast Etherealness on yourself until the end of the current turn." });
    if (subclassKey === "monsterslayer" && level >= 11) addResource({ id: "ranger.monster-slayer.magic-users-nemesis", name: "Magic-User's Nemesis", max: 1, recharge: "short", source: classSource, description: "Reaction: attempt to foil a nearby spell or teleportation." });
    if (subclassKey === "drakewarden" && level >= 3) addResource({ id: "ranger.drakewarden.drake-companion", name: "Free Drake Summon", max: 1, source: classSource, description: "Summon the drake once per long rest without spending a spell slot." });
  }

  if (classKey === "rogue") {
    if (level >= 20) addResource({ id: "rogue.stroke-of-luck", name: "Stroke of Luck", max: 1, recharge: "short", source: className, description: "Turn a missed attack into a hit or a failed ability check into a natural 20." });
    if (subclassKey === "phantom" && level >= 3) addResource({ id: "rogue.phantom.wails", name: "Wails from the Grave", max: proficiencyBonus, source: classSource, description: "After Sneak Attack, deal necrotic damage to a second creature. Soul trinkets can provide additional uses." });
    if (subclassKey === "soulknife" && level >= 3) addResource({ id: "rogue.soulknife.psionic-energy", name: "Psionic Energy Dice", max: proficiencyBonus * 2, die: level >= 17 ? 12 : level >= 11 ? 10 : level >= 5 ? 8 : 6, unit: "dice", shortRestRestore: 1, source: classSource, description: "Fuel Psi-Bolstered Knack and Psychic Whispers. A bonus action can restore one die once per short or long rest." });
  }

  if (classKey === "sorcerer") {
    if (level >= 2) addResource({ id: "sorcerer.sorcery-points", name: "Sorcery Points", max: level, unit: "points", shortRestRestore: level >= 20 ? 4 : 0, source: classSource, description: `Fuel Flexible Casting, Metamagic, and eligible Sorcerous Origin features.${level >= 20 ? " Sorcerous Restoration returns four points after a short rest." : ""}` });
    if (subclassKey === "wildmagicsorcerer" && level >= 1) addResource({ id: "sorcerer.wild-magic.tides-of-chaos", name: "Tides of Chaos", max: 1, source: classSource, description: "Gain advantage once per long rest; the DM may restore it earlier by triggering a Wild Magic Surge." });
    if (subclassKey === "divinesoul" && level >= 1) addResource({ id: "sorcerer.divine-soul.favored-by-the-gods", name: "Favored by the Gods", max: 1, recharge: "short", source: classSource, description: "Add 2d4 to a failed saving throw or missed attack roll." });
    if (subclassKey === "shadowmagic" && level >= 1) addResource({ id: "sorcerer.shadow.strength-of-the-grave", name: "Strength of the Grave", max: 1, source: classSource, description: "Attempt to remain at 1 hit point when damage would reduce you to 0." });
    if (subclassKey === "clockworksoul" && level >= 1) addResource({ id: "sorcerer.clockwork.restore-balance", name: "Restore Balance", max: proficiencyBonus, source: classSource, description: "Reaction: cancel advantage or disadvantage on a nearby roll." });
  }

  if (classKey === "warlock") {
    if (level >= 11) {
      for (const [unlock, spellLevel] of [[11, 6], [13, 7], [15, 8], [17, 9]]) {
        if (level >= unlock) addResource({ id: `warlock.mystic-arcanum-${spellLevel}`, name: `Mystic Arcanum (${spellLevel}th)`, max: 1, source: className, description: `Cast the chosen ${spellLevel}th-level arcanum once without a spell slot.` });
      }
    }
    if (subclassKey === "archfey" && level >= 1) addResource({ id: "warlock.archfey.fey-presence", name: "Fey Presence", max: 1, recharge: "short", source: classSource, description: "Attempt to charm or frighten creatures in a nearby cube." });
    if (subclassKey === "greatoldone" && level >= 6) addResource({ id: "warlock.great-old-one.entropic-ward", name: "Entropic Ward", max: 1, recharge: "short", source: classSource, description: "Reaction: impose disadvantage on an attack and potentially gain advantage against its attacker." });
    if (subclassKey === "celestial" && level >= 1) addResource({ id: "warlock.celestial.healing-light", name: "Healing Light", max: level + 1, die: 6, unit: "d6 dice", source: classSource, description: "Spend dice as a bonus action to heal a creature you can see." });
    if (subclassKey === "hexblade" && level >= 1) addResource({ id: "warlock.hexblade.hexblades-curse", name: "Hexblade's Curse", max: 1, recharge: "short", source: classSource, description: "Curse one creature for improved damage, critical range, and healing when it dies." });
    if (subclassKey === "fathomless" && level >= 1) addResource({ id: "warlock.fathomless.tentacle", name: "Tentacle of the Deeps", max: proficiencyBonus, source: classSource, description: "Summon and command the spectral tentacle this many times per long rest." });
    if (subclassKey === "genie" && level >= 1) addResource({ id: "warlock.genie.bottled-respite", name: "Bottled Respite", max: 1, source: classSource, description: "Enter your Genie's Vessel once per long rest." });
    if (subclassKey === "genie" && level >= 6) addResource({ id: "warlock.genie.elemental-gift", name: "Elemental Gift Flight", max: proficiencyBonus, source: classSource, description: "Gain a flying speed for ten minutes this many times per long rest." });
    if (subclassKey === "undead" && level >= 1) addResource({ id: "warlock.undead.form-of-dread", name: "Form of Dread", max: proficiencyBonus, source: classSource, description: "Transform for temporary hit points, fear effects, and immunity to being frightened." });
  }

  if (classKey === "wizard") {
    addResource({ id: "wizard.arcane-recovery", name: "Arcane Recovery", max: 1, source: className, description: "After one short rest, recover spell-slot levels totaling half your wizard level rounded up." });
    if (subclassKey === "abjuration" && level >= 2) addResource({ id: "wizard.abjuration.arcane-ward", name: "Arcane Ward", max: Math.max(1, (level * 2) + abilityModifier("intelligence")), unit: "ward HP", recharge: "manual", source: classSource, description: "The ward absorbs damage and regains HP when you cast abjuration spells; adjust it manually as that happens." });
    if (subclassKey === "divination" && level >= 2) addResource({ id: "wizard.divination.portent", name: "Portent Dice", max: level >= 14 ? 3 : 2, unit: "dice", source: classSource, description: "Record these d20 rolls after a long rest and substitute them for eligible rolls." });
    if (subclassKey === "illusion" && level >= 10) addResource({ id: "wizard.illusion.illusory-self", name: "Illusory Self", max: 1, recharge: "short", source: classSource, description: "Reaction: make one attack against you miss." });
    if (subclassKey === "bladesinging" && level >= 2) addResource({ id: "wizard.bladesinging.bladesong", name: "Bladesong", max: proficiencyBonus, source: classSource, description: "Enter Bladesong as a bonus action this many times per long rest." });
    if (subclassKey === "chronurgy" && level >= 2) addResource({ id: "wizard.chronurgy.chronal-shift", name: "Chronal Shift", max: 2, source: classSource, description: "Reaction: force a nearby creature to reroll an attack, check, or saving throw." });
  }
}

resources.sort((a, b) => a.source.localeCompare(b.source) || a.name.localeCompare(b.name));

return {
  sections,
  resources,
  alwaysPreparedSpells,
  warnings: unique(warnings),
  totalLevel,
  proficiencyBonus,
  resolved: {
    race: selectedRace?.value.name ?? "",
    subrace: selectedSubrace?.value.name ?? "",
    classes: [...resolvedClasses.values()].map(item => ({ name: item.value.name, level: item.level })),
    subclasses: [...selectedSubclasses.values()].map(item => ({ name: item.value.name, parent: item.value.parent }))
  },
  options: {
    races: Object.entries(ALL_RACES)
      .map(([key, value]) => ({ key, name: value.name, source: value.source ?? "", settingOnly: value.settingOnly === true }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    subraces: Object.entries(ALL_SUBRACES)
      .map(([key, value]) => ({ key, name: value.name, parent: value.parent ?? "", source: value.source ?? "", settingOnly: value.settingOnly === true }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    classes: Object.entries(ALL_CLASSES)
      .map(([key, value]) => ({ key, name: value.name, source: value.source ?? "", settingOnly: value.settingOnly === true }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    subclasses: Object.entries(ALL_SUBCLASSES)
      .map(([key, value]) => ({ key, name: value.name, parent: value.parent ?? "", source: value.source ?? "", settingOnly: value.settingOnly === true }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }
};
}

/* =========================================================
   SOURCE / ERA SAFETY NOTES

   - MPMM = Mordenkainen Presents: Monsters of the Multiverse.
     It replaces many VGM/MToF race printings. Those names are
     aliases here so two versions never render simultaneously.
   - TCE reprints Artificer and several subclasses. Reprints are
     one catalog entry with both sources shown.
   - SCAG options reprinted in XGE/TCE (Sun Soul, Mastermind,
     Swashbuckler, Storm Sorcery, Bladesinging) are stored once.
   - EGtW, ERLW, GGtR, MOoT, SotDQ, and Plane Shift entries are
     official setting-specific material, marked settingOnly.
   - Oathbreaker is a DMG villainous option and is marked
     settingOnly so its source remains visible.
   - Unearthed Arcana and third-party options (including Blood,
     Moon, Community and Night clerics; Runechild; Cobalt Soul;
     Living Weapon; and Soul Knife monk) are not standard data.
     Add desired versions to the CUSTOM_* sections instead.
   - 2024 revised classes/species are not mixed into this engine.
   ========================================================= */
