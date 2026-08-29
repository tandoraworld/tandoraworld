export const DERIVED_VITAL_FIELDS = ["speed", "initiative", "passivePerception", "proficiencyBonus"];

export function abilityModifier(score) {
  return Math.floor(((Number(score) || 10) - 10) / 2);
}

export function proficiencyBonusForLevel(level) {
  const safeLevel = Math.min(20, Math.max(1, Math.floor(Number(level) || 1)));
  return 2 + Math.floor((safeLevel - 1) / 4);
}

export function baseWalkingSpeed(race, subrace = "") {
  const identity = `${race || ""} ${subrace || ""}`.toLowerCase();
  if (/centaur/.test(identity)) return 40;
  if (/wood elf|satyr|leonin|dhampir/.test(identity)) return 35;
  if (/aarakocra|dwarf|halfling|gnome|grung/.test(identity)) return 25;
  return 30;
}

export function classWalkingSpeedBonus(className, subclass, level) {
  const klass = String(className || "").toLowerCase();
  const archetype = String(subclass || "").toLowerCase();
  const safeLevel = Math.min(20, Math.max(1, Math.floor(Number(level) || 1)));
  let bonus = 0;
  if (/barbarian/.test(klass) && safeLevel >= 5) bonus += 10;
  if (/monk/.test(klass) && safeLevel >= 2) {
    bonus += safeLevel >= 18 ? 30 : safeLevel >= 14 ? 25 : safeLevel >= 10 ? 20 : safeLevel >= 6 ? 15 : 10;
  }
  if (/rogue/.test(klass) && /scout/.test(archetype) && safeLevel >= 9) bonus += 10;
  return bonus;
}

export function calculatedSpeed(identity = {}) {
  return baseWalkingSpeed(identity.race || identity.ancestry, identity.subrace)
    + classWalkingSpeedBonus(identity.className, identity.subclass, identity.level);
}

export function calculatedInitiative(sheet = {}) {
  const dexterity = abilityModifier(sheet.abilities?.dexterity);
  const level = Math.max(1, Number(sheet.identity?.level) || 1);
  const klass = String(sheet.identity?.className || "").toLowerCase();
  const subclass = String(sheet.identity?.subclass || "").toLowerCase();
  const wisdom = abilityModifier(sheet.abilities?.wisdom);
  const charisma = abilityModifier(sheet.abilities?.charisma);
  let bonus = dexterity;
  if (/ranger/.test(klass) && /gloom stalker/.test(subclass) && level >= 3) bonus += wisdom;
  if (/paladin/.test(klass) && /watchers/.test(subclass) && level >= 7) bonus += proficiencyBonusForLevel(level);
  if (/bard/.test(klass) && level >= 2) bonus += Math.floor(proficiencyBonusForLevel(level) / 2);
  if (/swashbuckler/.test(subclass) && level >= 3) bonus += charisma;
  if (/wizard/.test(klass) && /war magic|chronurgy/.test(subclass) && level >= 2) bonus += abilityModifier(sheet.abilities?.intelligence);
  if (/harengon/.test(`${sheet.identity?.race || ""} ${sheet.identity?.subrace || ""}`)) bonus += proficiencyBonusForLevel(level);
  if ((sheet.training?.feats || []).some((feat) => /alert/i.test(String(feat)))) bonus += 5;
  return bonus;
}

export function calculatedPassivePerception(sheet = {}) {
  const perception = sheet.skills?.perception || {};
  const proficiency = Math.min(2, Math.max(0, Number(perception.proficiency) || 0));
  const proficiencyBonus = proficiencyBonusForLevel(sheet.identity?.level);
  const observant = (sheet.training?.feats || []).some((feat) => /observant/i.test(String(feat)));
  return 10 + abilityModifier(sheet.abilities?.wisdom) + (proficiencyBonus * proficiency) + (observant ? 5 : 0);
}

export function calculatedDerivedVitals(sheet = {}) {
  const feats = sheet.training?.feats || [];
  const featSpeed = feats.reduce((bonus, feat) => bonus + (/mobile/i.test(String(feat)) ? 10 : /squat nimbleness/i.test(String(feat)) ? 5 : 0), 0);
  return {
    speed: calculatedSpeed(sheet.identity) + featSpeed,
    initiative: calculatedInitiative(sheet),
    passivePerception: calculatedPassivePerception(sheet),
    proficiencyBonus: proficiencyBonusForLevel(sheet.identity?.level),
  };
}

export function weaponAbilityModifier(attackMode, abilities = {}, spellcastingAbility = "intelligence") {
  const strength = abilityModifier(abilities.strength);
  const dexterity = abilityModifier(abilities.dexterity);
  if (attackMode === "melee") return strength;
  if (attackMode === "ranged") return dexterity;
  if (attackMode === "finesse") return Math.max(strength, dexterity);
  if (attackMode === "spell") return abilityModifier(abilities[spellcastingAbility]);
  return 0;
}

export function effectiveWeaponDamageFormula(attack = {}, abilities = {}, spellcastingAbility = "intelligence") {
  const formula = String(attack.damage || "").trim();
  if (!formula) return "";
  const abilityMode = String(attack.damageAbilityMode || "none");
  const resolvedMode = abilityMode === "auto" ? String(attack.attackMode || "custom") : abilityMode;
  const ability = resolvedMode === "strength"
    ? abilityModifier(abilities.strength)
    : resolvedMode === "dexterity"
      ? abilityModifier(abilities.dexterity)
      : resolvedMode === "spell"
        ? abilityModifier(abilities[spellcastingAbility])
        : weaponAbilityModifier(resolvedMode, abilities, spellcastingAbility);
  const extra = Number(attack.damageExtraBonus) || 0;
  const totalAdjustment = (abilityMode === "none" ? 0 : ability) + extra;
  if (!totalAdjustment) return formula;
  const parsed = formula.match(/^\s*(\d*d\d+)(?:\s*([+-])\s*(\d+))?\s*$/i);
  if (!parsed) return formula;
  const existing = (parsed[2] === "-" ? -1 : 1) * (Number(parsed[3]) || 0);
  const modifier = existing + totalAdjustment;
  if (!modifier) return parsed[1];
  return `${parsed[1]} ${modifier > 0 ? "+" : "-"} ${Math.abs(modifier)}`;
}
