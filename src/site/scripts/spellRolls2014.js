const DAMAGE_TYPES = "acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder";
const DICE_PATTERN = /\b(\d*)d(100|20|12|10|8|6|4)(?!\d)(?:\s*([+-])\s*(\d+|(?:your\s+)?spellcasting ability modifier))?/gi;

function cleanFormula(match) {
  const count = match[1] || "1";
  const modifier = match[3] ? ` ${match[3]} ${match[4].replace(/^your\s+/i, "")}` : "";
  return `${count}d${match[2]}${modifier}`;
}

function nearbyDamageType(sentence, index) {
  const nearby = sentence.slice(Math.max(0, index - 90), index + 150);
  const after = nearby.match(new RegExp(`\\b(${DAMAGE_TYPES})\\s+damage\\b`, "i"));
  return after ? after[1][0].toUpperCase() + after[1].slice(1).toLowerCase() : "";
}

function classifyRoll(sentence, index) {
  const nearest = (pattern) => {
    const regex = new RegExp(pattern.source, `${pattern.flags.replace("g", "")}g`);
    let best = Number.POSITIVE_INFINITY;
    let match;
    while ((match = regex.exec(sentence))) best = Math.min(best, Math.abs(match.index - index));
    return best;
  };
  const temporaryDistance = nearest(/temporary hit points?/i);
  const healingDistance = /hit points?|\bHP\b/i.test(sentence)
    ? Math.min(nearest(/regains?|restore(?:s|d)?|heals?/i), nearest(/hit points? restored/i))
    : Number.POSITIVE_INFINITY;
  // "Takes" and "deals" also occur in non-damage rules text (for example,
  // Reincarnate's d100 table determines the form a creature takes).  The
  // catalog's actual damage formulae include the word "damage", so require it.
  const damageDistance = nearest(/\bdamage\b/i);
  const closest = Math.min(temporaryDistance, healingDistance, damageDistance);
  if (Number.isFinite(closest)) {
    if (closest === temporaryDistance) return "temporary hit points";
    if (closest === healingDistance) return "healing";
    if (closest === damageDistance) return "damage";
  }
  const nearby = sentence.slice(Math.max(0, index - 120), index + 180);
  if (/bonus|subtract|reduce|reduction|roll|table|result|teleport|distance|minutes?|hours?|rounds?|creatures?|targets?/i.test(nearby)) return "effect";
  return "effect";
}

export function extractSpellRolls2014(spell = {}) {
  const description = String(spell.description || "");
  const sentences = description.split(/(?<=[.!?])\s+|\n+/).map((sentence) => sentence.trim()).filter(Boolean);
  const rolls = [];
  const seen = new Set();
  for (const sentence of sentences) {
    // Cantrip progression sentences repeat the base die as several totals. The
    // portal scales the original formula from character level instead.
    if (/damage increases? by|when you reach (?:5th|11th|17th) level/i.test(sentence)) continue;
    DICE_PATTERN.lastIndex = 0;
    let match;
    while ((match = DICE_PATTERN.exec(sentence))) {
      const formula = cleanFormula(match);
      const kind = classifyRoll(sentence, match.index);
      const damageType = kind === "damage" ? nearbyDamageType(sentence, match.index) : "";
      const key = `${kind}:${formula.toLowerCase()}:${damageType.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const label = kind === "damage"
        ? `${damageType || "Spell"} damage`
        : kind === "healing" ? "Healing" : kind === "temporary hit points" ? "Temporary HP" : "Spell effect";
      rolls.push({ id: `roll-${rolls.length + 1}`, kind, label, formula, damageType });
    }
  }
  return rolls;
}

export function additionalSpellRolls2014(spell = {}) {
  const rolls = Array.isArray(spell.rolls) ? spell.rolls : extractSpellRolls2014(spell);
  let usedDamage = false;
  let usedHealing = false;
  return rolls.filter((roll) => {
    if (roll.kind === "damage" && !usedDamage) { usedDamage = true; return false; }
    if (roll.kind === "healing" && !usedHealing) { usedHealing = true; return false; }
    return true;
  });
}
