/* D&D 5e 2014 / legacy spell-slot progression. */

const SLOT_TABLE = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 0, 0, 0, 0, 0, 0],
  [3, 0, 0, 0, 0, 0, 0, 0, 0],
  [4, 2, 0, 0, 0, 0, 0, 0, 0],
  [4, 3, 0, 0, 0, 0, 0, 0, 0],
  [4, 3, 2, 0, 0, 0, 0, 0, 0],
  [4, 3, 3, 0, 0, 0, 0, 0, 0],
  [4, 3, 3, 1, 0, 0, 0, 0, 0],
  [4, 3, 3, 2, 0, 0, 0, 0, 0],
  [4, 3, 3, 3, 1, 0, 0, 0, 0],
  [4, 3, 3, 3, 2, 0, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

const PACT_LEVEL_BY_WARLOCK = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5];
const PACT_COUNT_BY_WARLOCK = [0, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4];

const norm = (value) => String(value ?? "")
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[^a-z0-9]/g, "");

const clampLevel = (value) => Math.max(1, Math.min(20, Number(value) || 1));

export function calculateSpellSlotProgression(className, subclass, level) {
  const characterClass = norm(className);
  const characterSubclass = norm(subclass);
  const classLevel = clampLevel(level);

  if (characterClass === "warlock") {
    const pactLevel = PACT_LEVEL_BY_WARLOCK[classLevel];
    const slots = Array(9).fill(0);
    slots[pactLevel - 1] = PACT_COUNT_BY_WARLOCK[classLevel];
    return {
      slots,
      mode: "pact",
      label: `${PACT_COUNT_BY_WARLOCK[classLevel]} level ${pactLevel} Pact Magic slots`,
    };
  }

  const fullCasters = new Set(["bard", "cleric", "druid", "sorcerer", "wizard"]);
  let casterLevel = null;

  if (fullCasters.has(characterClass)) casterLevel = classLevel;
  else if (characterClass === "artificer") casterLevel = Math.ceil(classLevel / 2);
  else if (["paladin", "ranger"].includes(characterClass)) casterLevel = Math.floor(classLevel / 2);
  else if (characterClass === "fighter" && characterSubclass.includes("eldritchknight")) casterLevel = Math.floor(classLevel / 3);
  else if (characterClass === "rogue" && characterSubclass.includes("arcanetrickster")) casterLevel = Math.floor(classLevel / 3);

  if (casterLevel === null) return null;
  return {
    slots: [...SLOT_TABLE[Math.max(0, Math.min(20, casterLevel))]],
    mode: "spellcasting",
    label: `2014 spellcaster level ${casterLevel}`,
  };
}
