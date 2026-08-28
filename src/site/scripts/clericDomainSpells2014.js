const DOMAIN_SPELLS = {
  knowledge: [[1, "Command", "Identify"], [3, "Augury", "Suggestion"], [5, "Nondetection", "Speak with Dead"], [7, "Arcane Eye", "Confusion"], [9, "Legend Lore", "Scrying"]],
  life: [[1, "Bless", "Cure Wounds"], [3, "Lesser Restoration", "Spiritual Weapon"], [5, "Beacon of Hope", "Revivify"], [7, "Death Ward", "Guardian of Faith"], [9, "Mass Cure Wounds", "Raise Dead"]],
  light: [[1, "Burning Hands", "Faerie Fire"], [3, "Flaming Sphere", "Scorching Ray"], [5, "Daylight", "Fireball"], [7, "Guardian of Faith", "Wall of Fire"], [9, "Flame Strike", "Scrying"]],
  nature: [[1, "Animal Friendship", "Speak with Animals"], [3, "Barkskin", "Spike Growth"], [5, "Plant Growth", "Wind Wall"], [7, "Dominate Beast", "Grasping Vine"], [9, "Insect Plague", "Tree Stride"]],
  tempest: [[1, "Fog Cloud", "Thunderwave"], [3, "Gust of Wind", "Shatter"], [5, "Call Lightning", "Sleet Storm"], [7, "Control Water", "Ice Storm"], [9, "Destructive Wave", "Insect Plague"]],
  trickery: [[1, "Charm Person", "Disguise Self"], [3, "Mirror Image", "Pass without Trace"], [5, "Blink", "Dispel Magic"], [7, "Dimension Door", "Polymorph"], [9, "Dominate Person", "Modify Memory"]],
  war: [[1, "Divine Favor", "Shield of Faith"], [3, "Magic Weapon", "Spiritual Weapon"], [5, "Crusader's Mantle", "Spirit Guardians"], [7, "Freedom of Movement", "Stoneskin"], [9, "Flame Strike", "Hold Monster"]],
  death: [[1, "False Life", "Ray of Sickness"], [3, "Blindness/Deafness", "Ray of Enfeeblement"], [5, "Animate Dead", "Vampiric Touch"], [7, "Blight", "Death Ward"], [9, "Antilife Shell", "Cloudkill"]],
  arcana: [[1, "Detect Magic", "Magic Missile"], [3, "Magic Weapon", "Arcanist’s Magic Aura"], [5, "Dispel Magic", "Magic Circle"], [7, "Arcane Eye", "Secret Chest"], [9, "Planar Binding", "Teleportation Circle"]],
  forge: [[1, "Identify", "Searing Smite"], [3, "Heat Metal", "Magic Weapon"], [5, "Elemental Weapon", "Protection from Energy"], [7, "Fabricate", "Wall of Fire"], [9, "Animate Objects", "Creation"]],
  grave: [[1, "Bane", "False Life"], [3, "Gentle Repose", "Ray of Enfeeblement"], [5, "Revivify", "Vampiric Touch"], [7, "Blight", "Death Ward"], [9, "Antilife Shell", "Raise Dead"]],
  order: [[1, "Command", "Heroism"], [3, "Hold Person", "Zone of Truth"], [5, "Mass Healing Word", "Slow"], [7, "Compulsion", "Locate Creature"], [9, "Commune", "Dominate Person"]],
  peace: [[1, "Heroism", "Sanctuary"], [3, "Aid", "Warding Bond"], [5, "Beacon of Hope", "Sending"], [7, "Aura of Purity", "Resilient Sphere"], [9, "Greater Restoration", "Telepathic Bond"]],
  twilight: [[1, "Faerie Fire", "Sleep"], [3, "Moonbeam", "See Invisibility"], [5, "Aura of Vitality", "Tiny Hut"], [7, "Aura of Life", "Greater Invisibility"], [9, "Circle of Power", "Mislead"]],
  ambition: [[1, "Bane", "Disguise Self"], [3, "Mirror Image", "Ray of Enfeeblement"], [5, "Bestow Curse", "Vampiric Touch"], [7, "Death Ward", "Dimension Door"], [9, "Dominate Person", "Modify Memory"]],
  solidarity: [[1, "Bless", "Guiding Bolt"], [3, "Aid", "Warding Bond"], [5, "Beacon of Hope", "Crusader's Mantle"], [7, "Aura of Life", "Guardian of Faith"], [9, "Circle of Power", "Mass Cure Wounds"]],
  strengthdomain: [[1, "Divine Favor", "Shield of Faith"], [3, "Enhance Ability", "Protection from Poison"], [5, "Haste", "Protection from Energy"], [7, "Dominate Beast", "Stoneskin"], [9, "Destructive Wave", "Insect Plague"]],
  zeal: [[1, "Searing Smite", "Thunderous Smite"], [3, "Magic Weapon", "Shatter"], [5, "Haste", "Fireball"], [7, "Fire Shield", "Freedom of Movement"], [9, "Destructive Wave", "Flame Strike"]],
};

const DOMAIN_ALIASES = {
  knowledgedomain: "knowledge", lifedomain: "life", lightdomain: "light", naturedomain: "nature",
  tempestdomain: "tempest", trickerydomain: "trickery", wardomain: "war", deathdomain: "death",
  arcanadomain: "arcana", forgedomain: "forge", gravedomain: "grave", orderdomain: "order",
  peacedomain: "peace", twilightdomain: "twilight", ambitiondomain: "ambition",
  solidaritydomain: "solidarity", strength: "strengthdomain", strengthdomain: "strengthdomain", zealdomain: "zeal",
};

const key = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function clericDomainKey(value) {
  const normalized = key(value);
  if (DOMAIN_SPELLS[normalized]) return normalized;
  return DOMAIN_ALIASES[normalized] || "";
}

export function clericDomainSpellRows(domain) {
  return DOMAIN_SPELLS[clericDomainKey(domain)] || [];
}

export function clericDomainSpellDescription(domain) {
  const rows = clericDomainSpellRows(domain);
  if (!rows.length) return "No standard domain-spell list is configured; the DM may add the campaign's list manually.";
  return `Always prepared and do not count against prepared spells. ${rows.map(([level, ...spells]) => `Cleric ${level}: ${spells.join(", ")}`).join(" · ")}`;
}

export function clericDomainSpellsAtLevel(domain, clericLevel) {
  const domainKey = clericDomainKey(domain);
  const level = Math.max(1, Math.min(20, Math.floor(Number(clericLevel) || 1)));
  return (DOMAIN_SPELLS[domainKey] || []).flatMap(([unlockLevel, ...spells]) => unlockLevel <= level
    ? spells.map((name) => ({ name, unlockLevel, source: `${domainKey} domain` }))
    : []);
}

export const CLERIC_DOMAIN_SPELLS_2014 = DOMAIN_SPELLS;
