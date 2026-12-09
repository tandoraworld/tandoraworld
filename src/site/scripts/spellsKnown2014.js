const BARD_KNOWN = [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22];
const SORCERER_KNOWN = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15];
const WARLOCK_KNOWN = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];
const RANGER_KNOWN = [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11];
const THIRD_CASTER_KNOWN = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];

function safeLevel(value) {
  return Math.min(20, Math.max(1, Math.floor(Number(value) || 1)));
}

function progressionCantrips(className, level, subclass = "") {
  const klass = String(className || "").toLowerCase();
  const archetype = String(subclass || "").toLowerCase();
  if (/bard|cleric|druid/.test(klass)) return level >= 10 ? 4 : level >= 4 ? 3 : 2;
  if (/sorcerer/.test(klass)) return level >= 10 ? 6 : level >= 4 ? 5 : 4;
  if (/warlock/.test(klass)) return level >= 10 ? 4 : level >= 4 ? 3 : 2;
  if (/wizard/.test(klass)) return level >= 10 ? 5 : level >= 4 ? 4 : 3;
  if (/artificer/.test(klass)) return level >= 14 ? 4 : level >= 10 ? 3 : 2;
  if ((/fighter/.test(klass) && /eldritch knight/.test(archetype)) || (/rogue/.test(klass) && /arcane trickster/.test(archetype))) {
    if (level < 3) return 0;
    return level >= 10 ? 4 : 3;
  }
  return 0;
}

export function spellsKnownLimit2014({ className, subclass, level, spellcastingModifier = 0 } = {}) {
  const safe = safeLevel(level);
  const klass = String(className || "").toLowerCase();
  const archetype = String(subclass || "").toLowerCase();
  const cantrips = progressionCantrips(klass, safe, archetype);
  if (/bard/.test(klass)) return { mode: "known", leveled: BARD_KNOWN[safe - 1], cantrips };
  if (/sorcerer/.test(klass)) return { mode: "known", leveled: SORCERER_KNOWN[safe - 1], cantrips };
  if (/warlock/.test(klass)) return { mode: "known", leveled: WARLOCK_KNOWN[safe - 1], cantrips };
  if (/ranger/.test(klass)) return { mode: "known", leveled: RANGER_KNOWN[safe - 1], cantrips };
  if ((/fighter/.test(klass) && /eldritch knight/.test(archetype)) || (/rogue/.test(klass) && /arcane trickster/.test(archetype))) {
    return { mode: "known", leveled: THIRD_CASTER_KNOWN[safe - 1], cantrips };
  }
  if (/wizard/.test(klass)) {
    return { mode: "spellbook", leveled: 6 + ((safe - 1) * 2), cantrips, prepared: Math.max(1, safe + spellcastingModifier) };
  }
  if (/cleric|druid/.test(klass)) return { mode: "prepared", leveled: null, cantrips, prepared: Math.max(1, safe + spellcastingModifier) };
  if (/paladin/.test(klass)) return { mode: "prepared", leveled: null, cantrips, prepared: Math.max(1, Math.floor(safe / 2) + spellcastingModifier) };
  if (/artificer/.test(klass)) return { mode: "prepared", leveled: null, cantrips, prepared: Math.max(1, Math.floor(safe / 2) + spellcastingModifier) };
  return { mode: "unlimited", leveled: null, cantrips: null };
}

export function spellbookCountingSummary(spells = [], limit = {}) {
  const counted = spells.filter((spell) => spell?.countsAgainstKnown !== false && !spell?.alwaysPreparedSource);
  const cantrips = counted.filter((spell) => Number(spell?.level) === 0).length;
  const leveled = counted.filter((spell) => Number(spell?.level) > 0).length;
  return { cantrips, leveled, total: spells.length, limit };
}
