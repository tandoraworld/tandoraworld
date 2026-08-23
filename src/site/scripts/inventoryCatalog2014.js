// Searchable 2014/legacy equipment catalogue for the Tandora player portal.
// Campaign-specific loot is sourced from Tandora's Obsidian notes; mundane
// equipment uses the same legacy ruleset as the portal's spell/weapon data.

const slug = (value) => String(value || "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/(^-|-$)/g, "");

const item = (name, category, unitWeight = 0, notes = "", options = {}) => ({
  id: options.id || `${slug(category)}-${slug(name)}`,
  name,
  category,
  unitWeight,
  unitVolume: Number(options.unitVolume) || 0,
  quantity: Math.max(1, Number(options.quantity) || 1),
  notes,
  kind: options.kind || "standard",
  activation: options.activation || null,
  dmOnly: options.dmOnly === true,
  featured: options.featured === true,
});

const CUSTOM_ITEMS = [
  item("Custom item", "Custom", 0, "A blank, fully editable inventory item.", { kind: "custom", featured: true }),
  item("Custom magical item", "Custom", 0, "A blank magical item with an editable effect table and charge controls.", { kind: "customMagic", dmOnly: true, featured: true }),
];

const TANDORA_LOOT = [
  item("Tankard of the Last Call", "Tandora loot", 1, "Once per long rest, roll a d4. Its complete effect table is included automatically.", { kind: "tankard", dmOnly: true, featured: true }),
  item("Mirror Shard of Yesterday", "Tandora loot", 0, "A black glass fragment that never reflects the present moment. Once per long rest, ask: What happened here within the last hour that time moved?", { kind: "fixedMagic", activation: { name: "Look Back", description: "Ask: What happened here within the last hour that time moved?" }, dmOnly: true, featured: true }),
  item("Feather of the Unlived Hour", "Tandora loot", 0, "A silvery-grey feather that sheds faint dust resembling falling ash. Once per long rest, reroll initiative or force any creature to reroll any roll.", { kind: "fixedMagic", activation: { name: "Unlived Choice", description: "Choose one: reroll initiative, or force any creature to reroll any roll." }, dmOnly: true, featured: true }),
  item("Cloak of Deep Time", "Tandora loot", 1, "While worn, grants resistance to temporal effects and immunity to temporal damage. Once per long rest, rewind the preceding five minutes.", { kind: "fixedMagic", activation: { name: "Rewind", description: "Rewind the preceding five minutes." }, dmOnly: true }),
  item("Bag of Holding", "Tandora loot", 15, "Enables the portal's 500 lb / 64 ft³ extradimensional capacity tracker.", { kind: "bag", dmOnly: true, featured: true }),
];

const CURRENCY = [
  ["Copper pieces (cp)", 0.02], ["Silver pieces (sp)", 0.02], ["Electrum pieces (ep)", 0.02],
  ["Gold pieces (gp)", 0.02], ["Platinum pieces (pp)", 0.02],
].map(([name, weight]) => item(name, "Currency", weight, "Fifty coins weigh 1 lb."));

const ARMOR = [
  ["Padded armor", 8, "Light armor · AC 11 + DEX · Disadvantage on Stealth"],
  ["Leather armor", 10, "Light armor · AC 11 + DEX"],
  ["Studded leather armor", 13, "Light armor · AC 12 + DEX"],
  ["Hide armor", 12, "Medium armor · AC 12 + DEX (maximum +2)"],
  ["Chain shirt", 20, "Medium armor · AC 13 + DEX (maximum +2)"],
  ["Scale mail", 45, "Medium armor · AC 14 + DEX (maximum +2) · Disadvantage on Stealth"],
  ["Breastplate", 20, "Medium armor · AC 14 + DEX (maximum +2)"],
  ["Half plate", 40, "Medium armor · AC 15 + DEX (maximum +2) · Disadvantage on Stealth"],
  ["Ring mail", 40, "Heavy armor · AC 14 · Disadvantage on Stealth"],
  ["Chain mail", 55, "Heavy armor · AC 16 · STR 13 · Disadvantage on Stealth"],
  ["Splint armor", 60, "Heavy armor · AC 17 · STR 15 · Disadvantage on Stealth"],
  ["Plate armor", 65, "Heavy armor · AC 18 · STR 15 · Disadvantage on Stealth"],
  ["Shield", 6, "Shield · +2 AC while wielded"],
].map(([name, weight, notes]) => item(name, "Armor & shields", weight, notes));

const AMMUNITION = [
  ["Arrows", 1, 20, "Ammunition for bows."],
  ["Crossbow bolts", 1.5, 20, "Ammunition for crossbows."],
  ["Blowgun needles", 1, 50, "Ammunition for blowguns."],
  ["Sling bullets", 1.5, 20, "Ammunition for slings."],
].map(([name, weight, quantity, notes]) => item(name, "Ammunition", weight / quantity, notes, { quantity }));

const ADVENTURING_GEAR = [
  ["Abacus", 2], ["Acid (vial)", 1, "As an action, splash or throw it as an improvised weapon."],
  ["Alchemist's fire (flask)", 1, "Sticky fluid that ignites when exposed to air."],
  ["Antitoxin (vial)", 0, "Grants advantage on saves against poison for 1 hour."],
  ["Backpack", 5, "Holds 1 cubic foot or 30 lb of gear."], ["Ball bearings (bag of 1,000)", 2],
  ["Barrel", 70, "Holds 40 gallons liquid or 4 cubic feet solid."], ["Basket", 2, "Holds 2 cubic feet or 40 lb."],
  ["Bedroll", 7], ["Bell", 0], ["Blanket", 3], ["Block and tackle", 5], ["Book", 5],
  ["Bottle, glass", 2, "Holds 1½ pints."], ["Bucket", 2, "Holds 3 gallons or ½ cubic foot."],
  ["Caltrops (bag of 20)", 2], ["Candle", 0], ["Case, crossbow bolt", 1, "Holds up to 20 crossbow bolts."],
  ["Case, map or scroll", 1, "Holds up to ten sheets of paper or five sheets of parchment."],
  ["Chain (10 feet)", 10], ["Chalk (1 piece)", 0], ["Chest", 25, "Holds 12 cubic feet or 300 lb."],
  ["Climber's kit", 12], ["Clothes, common", 3], ["Clothes, costume", 4], ["Clothes, fine", 6],
  ["Clothes, traveler's", 4], ["Component pouch", 2, "Watertight spell-component pouch."],
  ["Crowbar", 5, "Grants advantage on STR checks where leverage applies."], ["Fishing tackle", 4],
  ["Flask or tankard", 1, "Holds 1 pint."], ["Grappling hook", 4], ["Hammer", 3], ["Hammer, sledge", 10],
  ["Healer's kit", 3, "Ten uses; stabilize a creature without a Medicine check."],
  ["Holy symbol: amulet", 1], ["Holy symbol: emblem", 0], ["Holy symbol: reliquary", 2],
  ["Holy water (flask)", 1], ["Hourglass", 1], ["Hunting trap", 25], ["Ink (1-ounce bottle)", 0],
  ["Ink pen", 0], ["Jug or pitcher", 4, "Holds 1 gallon."], ["Ladder (10 feet)", 25], ["Lamp", 1],
  ["Lantern, bullseye", 2], ["Lantern, hooded", 2], ["Lock", 1], ["Magnifying glass", 0],
  ["Manacles", 6], ["Mess kit", 1], ["Mirror, steel", 0.5], ["Oil (flask)", 1], ["Paper (one sheet)", 0],
  ["Parchment (one sheet)", 0], ["Perfume (vial)", 0], ["Pick, miner's", 10], ["Piton", 0.25],
  ["Poison, basic (vial)", 0], ["Pole (10 feet)", 7], ["Pot, iron", 10],
  ["Potion of healing", 0.5, "Regain 2d4 + 2 hit points when consumed."],
  ["Potion of greater healing", 0.5, "Regain 4d4 + 4 hit points when consumed."],
  ["Potion of superior healing", 0.5, "Regain 8d4 + 8 hit points when consumed."],
  ["Potion of supreme healing", 0.5, "Regain 10d4 + 20 hit points when consumed."],
  ["Pouch", 1, "Holds ⅕ cubic foot or 6 lb."], ["Quiver", 1, "Holds up to 20 arrows."],
  ["Ram, portable", 35], ["Rations (1 day)", 2], ["Robes", 4], ["Rope, hempen (50 feet)", 10],
  ["Rope, silk (50 feet)", 5], ["Sack", 0.5, "Holds 1 cubic foot or 30 lb."], ["Scale, merchant's", 3],
  ["Sealing wax", 0], ["Shovel", 5], ["Signal whistle", 0], ["Signet ring", 0], ["Soap", 0],
  ["Spellbook", 3, "A leather-bound tome with 100 blank vellum pages."], ["Spikes, iron (10)", 5],
  ["Spyglass", 1], ["Tent, two-person", 20], ["Tinderbox", 1], ["Torch", 1], ["Vial", 0],
  ["Waterskin", 5, "Full weight; holds 4 pints."], ["Whetstone", 1],
].map(([name, weight, notes = ""]) => item(name, "Adventuring gear", weight, notes));

const CONTAINERS = [
  ["Alms box", 1], ["Chest, small", 15], ["Map case", 1], ["Scroll case", 1],
  ["Incense (block)", 0], ["Censer", 1], ["Vestments", 4], ["Reliquary", 2],
].map(([name, weight]) => item(name, "Containers & religious gear", weight));

const PACKS = [
  ["Burglar's pack", "Backpack, ball bearings, 10 ft string, bell, 5 candles, crowbar, hammer, 10 pitons, hooded lantern, 2 oil flasks, 5 days rations, tinderbox, and waterskin; 50 ft hempen rope strapped outside."],
  ["Diplomat's pack", "Chest, 2 map/scroll cases, fine clothes, ink, ink pen, lamp, 2 oil flasks, 5 sheets paper, perfume, sealing wax, and soap."],
  ["Dungeoneer's pack", "Backpack, crowbar, hammer, 10 pitons, 10 torches, tinderbox, 10 days rations, and waterskin; 50 ft hempen rope strapped outside."],
  ["Entertainer's pack", "Backpack, bedroll, 2 costumes, 5 candles, 5 days rations, waterskin, and disguise kit."],
  ["Explorer's pack", "Backpack, bedroll, mess kit, tinderbox, 10 torches, 10 days rations, and waterskin; 50 ft hempen rope strapped outside."],
  ["Priest's pack", "Backpack, blanket, 10 candles, tinderbox, alms box, 2 incense blocks, censer, vestments, 2 days rations, and waterskin."],
  ["Scholar's pack", "Backpack, book of lore, ink, ink pen, 10 sheets parchment, little bag of sand, and a small knife."],
].map(([name, notes]) => item(name, "Equipment packs", 0, notes));

const TOOLS = [
  ["Alchemist's supplies", 8], ["Brewer's supplies", 9], ["Calligrapher's supplies", 5],
  ["Carpenter's tools", 6], ["Cartographer's tools", 6], ["Cobbler's tools", 5], ["Cook's utensils", 8],
  ["Glassblower's tools", 5], ["Jeweler's tools", 2], ["Leatherworker's tools", 5], ["Mason's tools", 8],
  ["Painter's supplies", 5], ["Potter's tools", 3], ["Smith's tools", 8], ["Tinker's tools", 10],
  ["Weaver's tools", 5], ["Woodcarver's tools", 5], ["Disguise kit", 3], ["Forgery kit", 5],
  ["Herbalism kit", 3], ["Navigator's tools", 2], ["Poisoner's kit", 2], ["Thieves' tools", 1],
  ["Dice set", 0], ["Dragonchess set", 0.5], ["Playing card set", 0], ["Three-Dragon Ante set", 0],
  ["Bagpipes", 6], ["Drum", 3], ["Dulcimer", 10], ["Flute", 1], ["Horn", 2], ["Lute", 2],
  ["Lyre", 2], ["Pan flute", 2], ["Shawm", 1], ["Viol", 1],
].map(([name, weight]) => item(name, "Tools & instruments", weight));

const MOUNTS_AND_VEHICLES = [
  ["Bit and bridle", 1], ["Carriage", 600], ["Cart", 200], ["Chariot", 100], ["Feed (per day)", 10],
  ["Saddle, exotic", 40], ["Saddle, military", 30], ["Saddle, pack", 15], ["Saddle, riding", 25],
  ["Saddlebags", 8], ["Sled", 300],
].map(([name, weight]) => item(name, "Tack & vehicles", weight));

export const INVENTORY_WEAPON_WEIGHTS = {
  "Club": 2, "Dagger": 1, "Greatclub": 10, "Handaxe": 2, "Javelin": 2, "Light Hammer": 2,
  "Mace": 4, "Quarterstaff": 4, "Sickle": 2, "Spear": 3, "Light Crossbow": 5, "Dart": 0.25,
  "Shortbow": 2, "Sling": 0, "Battleaxe": 4, "Flail": 2, "Glaive": 6, "Greataxe": 7,
  "Greatsword": 6, "Halberd": 6, "Lance": 6, "Longsword": 3, "Maul": 10, "Morningstar": 4,
  "Pike": 18, "Rapier": 2, "Scimitar": 3, "Shortsword": 2, "Trident": 4, "War Pick": 2,
  "Warhammer": 2, "Whip": 3, "Blowgun": 1, "Hand Crossbow": 3, "Heavy Crossbow": 18,
  "Longbow": 2, "Net": 3,
};

export const INVENTORY_CATALOG = [
  ...CUSTOM_ITEMS,
  ...TANDORA_LOOT,
  ...CURRENCY,
  ...ARMOR,
  ...AMMUNITION,
  ...ADVENTURING_GEAR,
  ...CONTAINERS,
  ...PACKS,
  ...TOOLS,
  ...MOUNTS_AND_VEHICLES,
];
