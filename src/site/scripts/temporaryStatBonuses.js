export const TEMPORARY_STAT_BONUS_FIELDS = [
  "armorClass",
  "spellSaveDc",
  "spellAttackBonus",
  "speed",
  "initiative",
  "passivePerception",
  "weaponAttackBonus",
  "weaponDamageBonus",
];

export function normalizeTemporaryStatBonuses(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    enabled: source.enabled === true,
    active: source.active === true,
    values: Object.fromEntries(TEMPORARY_STAT_BONUS_FIELDS.map((field) => [field, Number(source.values?.[field]) || 0])),
  };
}

export function combinedActiveStatBonuses(sources = []) {
  const totals = Object.fromEntries(TEMPORARY_STAT_BONUS_FIELDS.map((field) => [field, 0]));
  const activeSources = [];
  for (const source of sources) {
    const bonuses = normalizeTemporaryStatBonuses(source?.statBonuses);
    const available = source?.available !== false && (source?.quantity == null || Number(source.quantity) > 0);
    if (!bonuses.enabled || !bonuses.active || !available) continue;
    let contributes = false;
    for (const field of TEMPORARY_STAT_BONUS_FIELDS) {
      totals[field] += bonuses.values[field];
      if (bonuses.values[field]) contributes = true;
    }
    if (contributes) activeSources.push(String(source?.name || "Unnamed bonus"));
  }
  return { totals, sources: activeSources };
}
