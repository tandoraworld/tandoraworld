const RESOURCE_MODES = new Set(["auto", "slots", "ki", "free"]);

const key = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function normalizeSpellCastingFields(spell = {}) {
  const rawCost = spell.resourceCost;
  const numericCost = rawCost === "" || rawCost === null || rawCost === undefined ? null : Number(rawCost);
  return {
    castingResource: RESOURCE_MODES.has(spell.castingResource) ? spell.castingResource : "auto",
    resourceCost: Number.isFinite(numericCost) ? Math.max(0, Math.floor(numericCost)) : null,
  };
}

export function suggestedMonkKiCost(spell = {}, subclass = "") {
  const level = Math.max(0, Math.floor(Number(spell.level) || 0));
  if (level === 0) return 0;
  const spellKey = key(spell.name);
  const subclassKey = key(subclass);
  const shadowArts = new Set(["darkness", "darkvision", "passwithouttrace", "silence"]);
  if ((subclassKey.includes("shadow") || subclassKey.includes("wayofshadow")) && shadowArts.has(spellKey)) return 2;
  return Math.max(1, level + 1);
}

export function resolveSpellCastingPlan({ spell = {}, className = "", subclass = "" } = {}) {
  const level = Math.max(0, Math.floor(Number(spell.level) || 0));
  if (level === 0) return { kind: "free", cost: 0, automatic: true };

  const fields = normalizeSpellCastingFields(spell);
  const monk = key(className) === "monk";
  const kind = fields.castingResource === "auto"
    ? (monk ? "ki" : "slots")
    : fields.castingResource;

  if (kind === "ki") {
    const cost = fields.resourceCost === null ? suggestedMonkKiCost(spell, subclass) : fields.resourceCost;
    return { kind: cost === 0 ? "free" : "ki", cost, automatic: fields.castingResource === "auto" };
  }
  if (kind === "free") return { kind: "free", cost: 0, automatic: fields.castingResource === "auto" };
  return { kind: "slots", cost: 1, automatic: fields.castingResource === "auto" };
}

export const SPELL_CASTING_RESOURCE_TESTING = { key };
